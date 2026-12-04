using System.Security.Claims;
using InternetBanking.API.Data;
using InternetBanking.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InternetBanking.API.Controllers;

[ApiController]
[Authorize(Roles = "Cliente")]
[Route("api/clientes")]
public class ClientesController(BankDbContext db) : ControllerBase
{
    private int ClienteAutenticadoId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet("me")]
    public async Task<IActionResult> MiPerfil(CancellationToken cancellationToken)
    {
        var cliente = await db.Clientes.AsNoTracking()
            .Where(x => x.Id == ClienteAutenticadoId)
            .Select(x => new { x.Id, x.Nombre, x.Apellido, x.Telefono, x.Direccion })
            .SingleOrDefaultAsync(cancellationToken);

        return cliente is null ? NotFound(new { mensaje = "Cliente no encontrado." }) : Ok(cliente);
    }

    // Ruta compatible con la consulta directa de cuentas por identificador.
    // Solo permite consultar las cuentas del cliente autenticado.
    [HttpGet("{id:int}/cuentas")]
    public async Task<IActionResult> CuentasDelCliente(int id, CancellationToken cancellationToken)
    {
        if (id != ClienteAutenticadoId)
            return Forbid();

        var cuentas = await db.Cuentas.AsNoTracking()
            .Where(x => x.ClienteId == ClienteAutenticadoId)
            .OrderBy(x => x.Id)
            .Select(x => new CuentaDto(x.Id, x.NumeroCuenta, x.TipoCuenta, x.Moneda, x.Saldo, x.Activa))
            .ToListAsync(cancellationToken);

        return Ok(cuentas);
    }
}
