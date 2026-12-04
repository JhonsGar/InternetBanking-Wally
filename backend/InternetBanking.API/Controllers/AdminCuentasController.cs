using InternetBanking.API.Data;
using InternetBanking.API.DTOs;
using InternetBanking.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InternetBanking.API.Controllers;

[ApiController]
[Authorize(Roles = "Administrador")]
[Route("api/admin/cuentas")]
public sealed class AdminCuentasController(
    BankDbContext db,
    AdminCuentasService cuentasService) : ControllerBase
{
    /// <summary>Lista las cuentas con su propietario para el panel administrativo.</summary>
    [HttpGet]
    public async Task<IActionResult> Listar(CancellationToken cancellationToken)
    {
        var cuentas = await db.Cuentas.AsNoTracking()
            .OrderByDescending(x => x.Id)
            .Select(x => new
            {
                x.Id,
                x.ClienteId,
                ClienteNombre = x.Cliente == null ? "" : x.Cliente.Nombre + " " + x.Cliente.Apellido,
                Cedula = x.Cliente == null ? "" : x.Cliente.Cedula,
                x.NumeroCuenta,
                x.TipoCuenta,
                x.Moneda,
                x.Saldo,
                x.Activa
            })
            .ToListAsync(cancellationToken);

        return Ok(cuentas);
    }

    /// <summary>Crea una cuenta para un cliente existente.</summary>
    [HttpPost]
    public async Task<IActionResult> CrearUna(
        [FromBody] CrearCuentaAdminRequest request,
        CancellationToken cancellationToken)
    {
        var resultado = await cuentasService.CrearAsync([request], cancellationToken);
        return resultado.Exito ? Ok(resultado) : BadRequest(resultado);
    }

    /// <summary>Crea cuentas para uno o varios clientes en una sola transacción.</summary>
    [HttpPost("lote")]
    public async Task<IActionResult> CrearLote(
        [FromBody] CrearCuentasAdminLoteRequest request,
        CancellationToken cancellationToken)
    {
        var resultado = await cuentasService.CrearAsync(request.Cuentas ?? [], cancellationToken);
        return resultado.Exito ? Ok(resultado) : BadRequest(resultado);
    }
}
