using System.Security.Claims;
using InternetBanking.API.DTOs;
using InternetBanking.API.Data;
using Microsoft.EntityFrameworkCore;
using InternetBanking.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace InternetBanking.API.Controllers;

[ApiController]
[Authorize(Roles = "Cliente")]
[Route("api/transferencias")]
public class TransferenciasController(TransferenciaService service, BankDbContext db) : ControllerBase
{
    [HttpGet("destinatarios")]
    public async Task<IActionResult> Destinatarios(CancellationToken cancellationToken)
    {
        var clienteId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        // Solo se exponen nombre, número y tipo de cuentas activas de otros clientes.
        // No se devuelven cédulas, teléfonos, direcciones ni saldos de terceros.
        var destinatarios = await db.Cuentas.AsNoTracking()
            .Where(c => c.Activa && c.ClienteId != clienteId && c.Cliente != null && c.Cliente.Activo)
            .OrderBy(c => c.Cliente!.Nombre)
            .ThenBy(c => c.Cliente!.Apellido)
            .ThenBy(c => c.NumeroCuenta)
            .Select(c => new DestinatarioTransferenciaDto(
                c.Cliente!.Nombre + " " + c.Cliente.Apellido,
                c.NumeroCuenta,
                c.TipoCuenta,
                c.Moneda))
            .ToListAsync(cancellationToken);

        return Ok(destinatarios);
    }

    [HttpPost]
    public async Task<IActionResult> Crear(
        [FromBody] TransferenciaRequest request,
        CancellationToken cancellationToken)
    {
        var clienteId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var resultado = await service.EjecutarAsync(clienteId, request, cancellationToken);

        if (!resultado.Exito)
            return BadRequest(resultado);

        return Ok(resultado);
    }
}
