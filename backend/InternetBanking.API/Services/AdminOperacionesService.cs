using System.Data;
using InternetBanking.API.Data;
using InternetBanking.API.DTOs;
using InternetBanking.API.Models;
using Microsoft.EntityFrameworkCore;

namespace InternetBanking.API.Services;

/// <summary>
/// Ejecuta operaciones iniciadas por el administrador sobre cuentas existentes.
/// Cada lote se procesa dentro de una transacción SQL para evitar operaciones parciales.
/// </summary>
public sealed class AdminOperacionesService(BankDbContext db)
{
    private const decimal MaximoSqlDecimal18_2 = 9999999999999999.99m;
    private const int MaximoCuentasPorLote = 100;

    public async Task<AdminOperacionResultado> DepositarAsync(
        DepositoAdminRequest request,
        CancellationToken cancellationToken = default)
    {
        var depositos = request.Depositos ?? [];
        if (depositos.Count == 0)
            return Rechazar("Selecciona al menos una cuenta para depositar.");
        if (depositos.Count > MaximoCuentasPorLote)
            return Rechazar($"Puedes realizar depósitos a un máximo de {MaximoCuentasPorLote} cuentas por operación.");
        if (depositos.Any(x => x.CuentaId <= 0))
            return Rechazar("Todas las cuentas seleccionadas deben ser válidas.");
        if (depositos.Select(x => x.CuentaId).Distinct().Count() != depositos.Count)
            return Rechazar("No puedes seleccionar la misma cuenta más de una vez.");
        if (depositos.Any(x => !MontoValido(x.Monto)))
            return Rechazar("Cada depósito debe ser mayor que cero, tener máximo dos decimales y estar dentro del límite permitido.");

        var descripcion = NormalizarDescripcion(request.Descripcion, "Depósito administrativo");
        if (descripcion is null)
            return Rechazar("La descripción no puede superar 120 caracteres.");

        await using var transaction = await db.Database.BeginTransactionAsync(
            IsolationLevel.Serializable, cancellationToken);

        try
        {
            var ids = depositos.Select(x => x.CuentaId).OrderBy(x => x).ToArray();
            var cuentas = await db.Cuentas
                .Where(x => ids.Contains(x.Id))
                .OrderBy(x => x.Id)
                .ToListAsync(cancellationToken);

            if (cuentas.Count != ids.Length)
                return await RechazarAsync(transaction, "Una o varias cuentas seleccionadas no existen.", cancellationToken);
            if (cuentas.Any(x => !x.Activa))
                return await RechazarAsync(transaction, "Todas las cuentas destinatarias deben estar activas.", cancellationToken);

            var porId = cuentas.ToDictionary(x => x.Id);
            foreach (var deposito in depositos)
            {
                var cuenta = porId[deposito.CuentaId];
                if (cuenta.Saldo > MaximoSqlDecimal18_2 - deposito.Monto)
                    return await RechazarAsync(transaction,
                        $"El depósito en la cuenta {cuenta.NumeroCuenta} supera el saldo máximo permitido.", cancellationToken);
            }

            var referencia = $"DEP-{Guid.NewGuid():N}".ToUpperInvariant();
            var fecha = DateTime.UtcNow;
            foreach (var deposito in depositos)
            {
                var cuenta = porId[deposito.CuentaId];
                cuenta.Saldo += deposito.Monto;
                db.Transacciones.Add(new Transaccion
                {
                    CuentaId = cuenta.Id,
                    Referencia = referencia,
                    Tipo = "Credito",
                    Monto = deposito.Monto,
                    Descripcion = descripcion,
                    Fecha = fecha,
                    Estado = "Completada"
                });
            }

            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            var totalesPorMoneda = depositos
                .GroupBy(x => porId[x.CuentaId].Moneda)
                .Select(grupo => new TotalMonedaAdminDto(grupo.Key, grupo.Sum(x => x.Monto)))
                .OrderBy(x => x.Moneda)
                .ToList();

            return new AdminOperacionResultado(
                true,
                $"Depósitos aplicados correctamente a {depositos.Count} cuenta(s).",
                referencia,
                depositos.Count,
                totalesPorMoneda,
                cuentas.Select(x => new CuentaSaldoAdminDto(x.Id, x.NumeroCuenta, x.Saldo, x.Moneda)).ToList());
        }
        catch
        {
            await transaction.RollbackAsync(cancellationToken);
            throw;
        }
    }

    public async Task<AdminOperacionResultado> TransferirAsync(
        TransferenciaMultipleAdminRequest request,
        CancellationToken cancellationToken = default)
    {
        var destinos = request.Destinos ?? [];
        if (request.CuentaOrigenId <= 0)
            return Rechazar("Selecciona una cuenta de origen válida.");
        if (destinos.Count == 0)
            return Rechazar("Selecciona al menos una cuenta destinataria.");
        if (destinos.Count > MaximoCuentasPorLote)
            return Rechazar($"Puedes transferir a un máximo de {MaximoCuentasPorLote} cuentas por operación.");
        if (destinos.Any(x => x.CuentaDestinoId <= 0))
            return Rechazar("Todas las cuentas destinatarias deben ser válidas.");
        if (destinos.Any(x => x.CuentaDestinoId == request.CuentaOrigenId))
            return Rechazar("La cuenta de origen no puede ser también una cuenta destinataria.");
        if (destinos.Select(x => x.CuentaDestinoId).Distinct().Count() != destinos.Count)
            return Rechazar("No puedes seleccionar la misma cuenta destinataria más de una vez.");
        if (destinos.Any(x => !MontoValido(x.Monto)))
            return Rechazar("Cada transferencia debe ser mayor que cero, tener máximo dos decimales y estar dentro del límite permitido.");

        var descripcion = NormalizarDescripcion(request.Descripcion, "Transferencia administrativa");
        if (descripcion is null)
            return Rechazar("La descripción no puede superar 120 caracteres.");

        var ids = destinos.Select(x => x.CuentaDestinoId)
            .Append(request.CuentaOrigenId)
            .Distinct()
            .OrderBy(x => x)
            .ToArray();

        await using var transaction = await db.Database.BeginTransactionAsync(
            IsolationLevel.Serializable, cancellationToken);

        try
        {
            var cuentas = await db.Cuentas
                .Where(x => ids.Contains(x.Id))
                .OrderBy(x => x.Id)
                .ToListAsync(cancellationToken);

            if (cuentas.Count != ids.Length)
                return await RechazarAsync(transaction, "La cuenta de origen o alguna cuenta destinataria no existe.", cancellationToken);

            var porId = cuentas.ToDictionary(x => x.Id);
            var origen = porId[request.CuentaOrigenId];
            var destinosDb = destinos.Select(x => porId[x.CuentaDestinoId]).ToList();

            if (!origen.Activa)
                return await RechazarAsync(transaction, "La cuenta de origen está inactiva.", cancellationToken);
            if (destinosDb.Any(x => !x.Activa))
                return await RechazarAsync(transaction, "Todas las cuentas destinatarias deben estar activas.", cancellationToken);
            if (destinosDb.Any(x => !string.Equals(x.Moneda, origen.Moneda, StringComparison.OrdinalIgnoreCase)))
                return await RechazarAsync(transaction, "La cuenta de origen y todas las cuentas destinatarias deben usar la misma moneda.", cancellationToken);

            var total = destinos.Sum(x => x.Monto);
            if (origen.Saldo < total)
                return await RechazarAsync(transaction,
                    $"Saldo insuficiente. La cuenta de origen necesita {total:N2} {origen.Moneda} y tiene {origen.Saldo:N2}.", cancellationToken);

            foreach (var destinoRequest in destinos)
            {
                var destino = porId[destinoRequest.CuentaDestinoId];
                if (destino.Saldo > MaximoSqlDecimal18_2 - destinoRequest.Monto)
                    return await RechazarAsync(transaction,
                        $"La transferencia a la cuenta {destino.NumeroCuenta} supera el saldo máximo permitido.", cancellationToken);
            }

            origen.Saldo -= total;
            var referencia = $"TRF-{Guid.NewGuid():N}".ToUpperInvariant();
            var fecha = DateTime.UtcNow;
            var movimientos = new List<Transaccion>(destinos.Count * 2);

            foreach (var destinoRequest in destinos)
            {
                var destino = porId[destinoRequest.CuentaDestinoId];
                destino.Saldo += destinoRequest.Monto;

                movimientos.Add(new Transaccion
                {
                    CuentaId = origen.Id,
                    CuentaDestinoId = destino.Id,
                    Referencia = referencia,
                    Tipo = "Debito",
                    Monto = destinoRequest.Monto,
                    Descripcion = $"{descripcion} a {destino.NumeroCuenta}",
                    Fecha = fecha,
                    Estado = "Completada"
                });
                movimientos.Add(new Transaccion
                {
                    CuentaId = destino.Id,
                    CuentaDestinoId = origen.Id,
                    Referencia = referencia,
                    Tipo = "Credito",
                    Monto = destinoRequest.Monto,
                    Descripcion = $"{descripcion} desde {origen.NumeroCuenta}",
                    Fecha = fecha,
                    Estado = "Completada"
                });
            }

            db.Transacciones.AddRange(movimientos);
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return new AdminOperacionResultado(
                true,
                $"Transferencias aplicadas correctamente a {destinos.Count} cuenta(s).",
                referencia,
                destinos.Count,
                [new TotalMonedaAdminDto(origen.Moneda, total)],
                cuentas.Select(x => new CuentaSaldoAdminDto(x.Id, x.NumeroCuenta, x.Saldo, x.Moneda)).ToList());
        }
        catch
        {
            await transaction.RollbackAsync(cancellationToken);
            throw;
        }
    }

    private static bool MontoValido(decimal monto) =>
        monto > 0 && monto <= MaximoSqlDecimal18_2 && decimal.Round(monto, 2) == monto;

    private static string? NormalizarDescripcion(string? descripcion, string predeterminada)
    {
        var valor = string.IsNullOrWhiteSpace(descripcion) ? predeterminada : descripcion.Trim();
        return valor.Length <= 120 ? valor : null;
    }

    private static AdminOperacionResultado Rechazar(string mensaje) => new(false, mensaje);

    private static async Task<AdminOperacionResultado> RechazarAsync(
        Microsoft.EntityFrameworkCore.Storage.IDbContextTransaction transaction,
        string mensaje,
        CancellationToken cancellationToken)
    {
        await transaction.RollbackAsync(cancellationToken);
        return Rechazar(mensaje);
    }
}
