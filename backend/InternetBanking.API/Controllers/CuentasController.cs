using System.Security.Claims;
using InternetBanking.API.Data;
using InternetBanking.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InternetBanking.API.Controllers;

[ApiController]
[Authorize(Roles = "Cliente")]
[Route("api/cuentas")]
public class CuentasController(BankDbContext db) : ControllerBase
{
    private int ClienteAutenticadoId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<IActionResult> MisCuentas(CancellationToken cancellationToken)
    {
        var cuentas = await db.Cuentas.AsNoTracking()
            .Where(x => x.ClienteId == ClienteAutenticadoId)
            .OrderBy(x => x.Id)
            .Select(x => new CuentaDto(x.Id, x.NumeroCuenta, x.TipoCuenta, x.Moneda, x.Saldo, x.Activa))
            .ToListAsync(cancellationToken);

        return Ok(cuentas);
    }

    [HttpGet("{id:int}/saldo")]
    public async Task<IActionResult> ConsultarSaldo(int id, CancellationToken cancellationToken)
    {
        var cuenta = await db.Cuentas.AsNoTracking()
            .Where(x => x.Id == id && x.ClienteId == ClienteAutenticadoId)
            .Select(x => new { x.Id, x.NumeroCuenta, x.TipoCuenta, x.Moneda, x.Saldo })
            .SingleOrDefaultAsync(cancellationToken);

        return cuenta is null
            ? NotFound(new { mensaje = "Cuenta no encontrada." })
            : Ok(cuenta);
    }

    [HttpGet("{id:int}/transacciones")]
    public async Task<IActionResult> Transacciones(int id, CancellationToken cancellationToken)
    {
        var pertenece = await db.Cuentas.AnyAsync(
            x => x.Id == id && x.ClienteId == ClienteAutenticadoId, cancellationToken);
        if (!pertenece)
            return NotFound(new { mensaje = "Cuenta no encontrada." });

        var movimientos = await db.Transacciones.AsNoTracking()
            .Where(x => x.CuentaId == id)
            .OrderByDescending(x => x.Fecha)
            .ThenByDescending(x => x.Id)
            .Take(100)
            .Select(x => new TransaccionDto(
                x.Id, x.Referencia, x.Tipo, x.Monto, x.Descripcion, x.Fecha, x.Estado))
            .ToListAsync(cancellationToken);

        return Ok(movimientos);
    }
}
