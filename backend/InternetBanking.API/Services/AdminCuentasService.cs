using System.Security.Cryptography;
using System.Data;
using InternetBanking.API.Data;
using InternetBanking.API.DTOs;
using InternetBanking.API.Models;
using Microsoft.EntityFrameworkCore;

namespace InternetBanking.API.Services;

/// <summary>
/// Creación administrativa de cuentas para clientes existentes.
/// Las cuentas se crean con saldo cero; los fondos iniciales se registran
/// posteriormente mediante el servicio de depósitos para mantener el historial.
/// </summary>
public sealed class AdminCuentasService(BankDbContext db)
{
    private const int MaximoCuentasPorLote = 100;
    private static readonly HashSet<string> TiposPermitidos = new(StringComparer.OrdinalIgnoreCase)
    {
        "Ahorros", "Corriente"
    };
    private static readonly HashSet<string> MonedasPermitidas = new(StringComparer.OrdinalIgnoreCase)
    {
        "DOP", "USD", "EUR"
    };

    public async Task<CrearCuentasAdminResultado> CrearAsync(
        IReadOnlyCollection<CrearCuentaAdminRequest> solicitudes,
        CancellationToken cancellationToken = default)
    {
        if (solicitudes.Count == 0)
            return Rechazar("Selecciona al menos un cliente para crear una cuenta.");
        if (solicitudes.Count > MaximoCuentasPorLote)
            return Rechazar($"Puedes crear un máximo de {MaximoCuentasPorLote} cuentas por operación.");

        foreach (var solicitud in solicitudes)
        {
            if (solicitud.ClienteId <= 0)
                return Rechazar("Todas las cuentas deben estar asociadas a un cliente válido.");
            if (!TiposPermitidos.Contains(solicitud.TipoCuenta ?? string.Empty))
                return Rechazar("El tipo de cuenta debe ser Ahorros o Corriente.");
            if (!MonedasPermitidas.Contains(solicitud.Moneda ?? string.Empty))
                return Rechazar("La moneda debe ser DOP, USD o EUR.");
        }

        var clienteIds = solicitudes.Select(x => x.ClienteId).Distinct().OrderBy(x => x).ToArray();

        await using var transaccion = await db.Database.BeginTransactionAsync(
            IsolationLevel.Serializable, cancellationToken);

        try
        {
            var clientes = await db.Clientes
                .Where(x => clienteIds.Contains(x.Id) && x.Activo)
                .OrderBy(x => x.Id)
                .ToListAsync(cancellationToken);

            if (clientes.Count != clienteIds.Length)
            {
                await transaccion.RollbackAsync(cancellationToken);
                return Rechazar("Uno o varios clientes no existen o están inactivos. No se creó ninguna cuenta.");
            }

            var clientesPorId = clientes.ToDictionary(x => x.Id);
            var numerosGenerados = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var nuevasCuentas = new List<Cuenta>(solicitudes.Count);

            foreach (var solicitud in solicitudes)
            {
                var tipo = TiposPermitidos.First(x => string.Equals(x, solicitud.TipoCuenta, StringComparison.OrdinalIgnoreCase));
                var moneda = MonedasPermitidas.First(x => string.Equals(x, solicitud.Moneda, StringComparison.OrdinalIgnoreCase));
                var prefijo = tipo == "Ahorros" ? "AH" : "CC";
                var numero = await GenerarNumeroUnicoAsync(
                    prefijo, solicitud.ClienteId, numerosGenerados, cancellationToken);

                if (numero is null)
                {
                    await transaccion.RollbackAsync(cancellationToken);
                    return Rechazar("No fue posible generar un número de cuenta único. Intenta nuevamente.");
                }

                nuevasCuentas.Add(new Cuenta
                {
                    ClienteId = solicitud.ClienteId,
                    NumeroCuenta = numero,
                    TipoCuenta = tipo,
                    Moneda = moneda,
                    Saldo = 0m,
                    Activa = true
                });
            }

            db.Cuentas.AddRange(nuevasCuentas);
            await db.SaveChangesAsync(cancellationToken);
            await transaccion.CommitAsync(cancellationToken);

            var resultado = nuevasCuentas.Select(cuenta =>
            {
                var cliente = clientesPorId[cuenta.ClienteId];
                return new CuentaAdminCreadaDto(
                    cuenta.Id,
                    cliente.Id,
                    $"{cliente.Nombre} {cliente.Apellido}",
                    cliente.Cedula,
                    cuenta.NumeroCuenta,
                    cuenta.TipoCuenta,
                    cuenta.Moneda,
                    cuenta.Saldo,
                    cuenta.Activa);
            }).ToList();

            return new CrearCuentasAdminResultado(
                true,
                resultado.Count == 1
                    ? "La cuenta se creó correctamente con saldo inicial cero. Puedes realizar un depósito desde el módulo de operaciones."
                    : $"Se crearon {resultado.Count} cuentas correctamente con saldo inicial cero. Puedes realizar depósitos desde el módulo de operaciones.",
                resultado.Count,
                resultado);
        }
        catch (DbUpdateException)
        {
            await transaccion.RollbackAsync(cancellationToken);
            return Rechazar("No se pudieron guardar las cuentas. Verifica la conexión y vuelve a intentarlo.");
        }
        catch
        {
            await transaccion.RollbackAsync(cancellationToken);
            throw;
        }
    }

    private async Task<string?> GenerarNumeroUnicoAsync(
        string prefijo,
        int clienteId,
        HashSet<string> numerosGenerados,
        CancellationToken cancellationToken)
    {
        // El índice único de NumeroCuenta es la última barrera contra colisiones.
        // Ocho dígitos aleatorios reducen la posibilidad de colisión entre clientes.
        for (var intento = 0; intento < 20; intento++)
        {
            var sufijo = RandomNumberGenerator.GetInt32(0, 100_000_000);
            var numero = $"{prefijo}-{clienteId:D4}-{sufijo:D8}";

            if (numerosGenerados.Contains(numero))
                continue;

            var existe = await db.Cuentas.AnyAsync(
                x => x.NumeroCuenta == numero, cancellationToken);
            if (!existe)
            {
                numerosGenerados.Add(numero);
                return numero;
            }
        }

        return null;
    }

    private static CrearCuentasAdminResultado Rechazar(string mensaje) =>
        new(false, mensaje, 0);
}
