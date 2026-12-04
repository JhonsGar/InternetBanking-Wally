using InternetBanking.API.Data;
using InternetBanking.API.DTOs;
using InternetBanking.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InternetBanking.API.Controllers;

[ApiController]
[Authorize(Roles = "Administrador")]
[Route("api/admin/operaciones")]
public sealed class AdminOperacionesController(
    BankDbContext db,
    AdminOperacionesService operaciones) : ControllerBase
{
    /// <summary>
    /// Catálogo para que el administrador seleccione uno o varios clientes y sus cuentas.
    /// </summary>
    [HttpGet("catalogo")]
    public async Task<IActionResult> Catalogo(CancellationToken cancellationToken)
    {
        var clientes = await db.Clientes.AsNoTracking()
            .Where(x => x.Activo)
            .OrderBy(x => x.Nombre)
            .ThenBy(x => x.Apellido)
            .Select(x => new { x.Id, x.Nombre, x.Apellido, x.Cedula })
            .ToListAsync(cancellationToken);

        var clientesIds = clientes.Select(x => x.Id).ToArray();
        var cuentas = await db.Cuentas.AsNoTracking()
            .Where(x => clientesIds.Contains(x.ClienteId))
            .OrderBy(x => x.NumeroCuenta)
            .Select(x => new
            {
                x.Id,
                x.ClienteId,
                x.NumeroCuenta,
                x.TipoCuenta,
                x.Moneda,
                x.Saldo,
                x.Activa
            })
            .ToListAsync(cancellationToken);

        var resultado = clientes.Select(cliente => new
        {
            cliente.Id,
            cliente.Nombre,
            cliente.Apellido,
            cliente.Cedula,
            Cuentas = cuentas.Where(cuenta => cuenta.ClienteId == cliente.Id)
                .Select(cuenta => new
                {
                    cuenta.Id,
                    cuenta.NumeroCuenta,
                    cuenta.TipoCuenta,
                    cuenta.Moneda,
                    cuenta.Saldo,
                    cuenta.Activa
                }).ToList()
        }).ToList();

        return Ok(resultado);
    }

    /// <summary>Realiza depósitos individuales o por lote a cuentas existentes.</summary>
    [HttpPost("depositos")]
    public async Task<IActionResult> Depositar(
        [FromBody] DepositoAdminRequest request,
        CancellationToken cancellationToken)
    {
        var resultado = await operaciones.DepositarAsync(request, cancellationToken);
        return resultado.Exito ? Ok(resultado) : BadRequest(resultado);
    }

    /// <summary>
    /// Transfiere desde una cuenta de origen a una o varias cuentas destinatarias.
    /// La operación completa se confirma o se revierte como una unidad.
    /// </summary>
    [HttpPost("transferencias")]
    public async Task<IActionResult> Transferir(
        [FromBody] TransferenciaMultipleAdminRequest request,
        CancellationToken cancellationToken)
    {
        var resultado = await operaciones.TransferirAsync(request, cancellationToken);
        return resultado.Exito ? Ok(resultado) : BadRequest(resultado);
    }
}
