using System.Data;
using InternetBanking.API.Data;
using InternetBanking.API.DTOs;
using InternetBanking.API.Models;
using Microsoft.EntityFrameworkCore;

namespace InternetBanking.API.Services;

public class TransferenciaService(BankDbContext db)
{
    public async Task<TransferenciaResponse> EjecutarAsync(
        int clienteId,
        TransferenciaRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request.CuentaOrigenId <= 0)
            return new(false, "Debes seleccionar una cuenta de origen.");
        if ((!request.CuentaDestinoId.HasValue || request.CuentaDestinoId <= 0) &&
            string.IsNullOrWhiteSpace(request.CuentaDestinoNumero))
            return new(false, "Selecciona una cuenta propia o introduce el número de cuenta del beneficiario.");
        if (request.Monto <= 0 || request.Monto > 9999999999999999.99m || decimal.Round(request.Monto, 2) != request.Monto)
            return new(false, "El monto debe ser mayor que cero, tener máximo dos decimales y no superar el límite permitido.");

        var numeroDestino = request.CuentaDestinoNumero?.Trim();
        if (numeroDestino?.Length > 30)
            return new(false, "El número de cuenta de destino no es válido.");

        var descripcion = string.IsNullOrWhiteSpace(request.Descripcion)
            ? "Transferencia bancaria"
            : request.Descripcion.Trim();
        if (descripcion.Length > 150)
            return new(false, "La descripción admite hasta 150 caracteres.");

        await using var transaction = await db.Database.BeginTransactionAsync(
            IsolationLevel.Serializable, cancellationToken);

        try
        {
            var origen = await db.Cuentas.SingleOrDefaultAsync(
                x => x.Id == request.CuentaOrigenId && x.ClienteId == clienteId,
                cancellationToken);

            if (origen is null)
                return await RechazarAsync(transaction, "La cuenta de origen no existe o no pertenece al cliente autenticado.");

            Cuenta? destino;
            if (!string.IsNullOrWhiteSpace(numeroDestino))
            {
                destino = await db.Cuentas.SingleOrDefaultAsync(
                    x => x.NumeroCuenta == numeroDestino,
                    cancellationToken);
            }
            else
            {
                destino = await db.Cuentas.SingleOrDefaultAsync(
                    x => x.Id == request.CuentaDestinoId!.Value,
                    cancellationToken);
            }

            if (destino is null)
                return await RechazarAsync(transaction, "No existe una cuenta de destino con esos datos.");
            if (origen.Id == destino.Id)
                return await RechazarAsync(transaction, "La cuenta de origen y destino deben ser diferentes.");
            if (!origen.Activa || !destino.Activa)
                return await RechazarAsync(transaction, "Ambas cuentas deben estar activas.");
            if (!string.Equals(origen.Moneda, destino.Moneda, StringComparison.OrdinalIgnoreCase))
                return await RechazarAsync(transaction, "Las cuentas deben utilizar la misma moneda.");
            if (origen.Saldo < request.Monto)
                return await RechazarAsync(transaction, "Saldo insuficiente para realizar la transferencia.");

            origen.Saldo -= request.Monto;
            destino.Saldo += request.Monto;

            var fecha = DateTime.UtcNow;
            var referencia = $"TRF-{Guid.NewGuid():N}".ToUpperInvariant();
            db.Transacciones.AddRange(
                new Transaccion
                {
                    CuentaId = origen.Id,
                    CuentaDestinoId = destino.Id,
                    Referencia = referencia,
                    Tipo = "Debito",
                    Monto = request.Monto,
                    Descripcion = $"{descripcion} a {destino.NumeroCuenta}",
                    Fecha = fecha,
                    Estado = "Completada"
                },
                new Transaccion
                {
                    CuentaId = destino.Id,
                    CuentaDestinoId = origen.Id,
                    Referencia = referencia,
                    Tipo = "Credito",
                    Monto = request.Monto,
                    Descripcion = $"{descripcion} desde {origen.NumeroCuenta}",
                    Fecha = fecha,
                    Estado = "Completada"
                });

            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return new(true, "Transferencia realizada correctamente.", referencia,
                origen.Saldo, destino.Saldo);
        }
        catch
        {
            await transaction.RollbackAsync(cancellationToken);
            throw;
        }
    }

    private static async Task<TransferenciaResponse> RechazarAsync(
        Microsoft.EntityFrameworkCore.Storage.IDbContextTransaction transaction,
        string mensaje)
    {
        await transaction.RollbackAsync();
        return new(false, mensaje);
    }
}
