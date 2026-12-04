using InternetBanking.API.Data;
using InternetBanking.API.DTOs;
using InternetBanking.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InternetBanking.API.Controllers;

[ApiController]
[Authorize(Roles = "Administrador")]
[Route("api/admin/clientes")]
public class AdminClientesController(BankDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar(CancellationToken ct)
    {
        var clientes = await db.Clientes.AsNoTracking().OrderBy(x => x.Id)
            .Select(x => new { x.Id, x.Nombre, x.Apellido, x.Cedula, x.Telefono, x.Direccion, x.Activo, CantidadCuentas = x.Cuentas.Count })
            .ToListAsync(ct);
        return Ok(clientes);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Detalle(int id, CancellationToken ct)
    {
        var cliente = await db.Clientes.AsNoTracking()
            .Where(x => x.Id == id)
            .Select(x => new {
                x.Id, x.Nombre, x.Apellido, x.Cedula, x.Telefono, x.Direccion, x.Activo,
                Cuentas = x.Cuentas.OrderBy(c => c.Id).Select(c => new {
                    c.Id, c.NumeroCuenta, c.TipoCuenta, c.Moneda, c.Saldo, c.Activa,
                    Transacciones = c.Transacciones.OrderByDescending(t => t.Fecha).Take(10)
                        .Select(t => new { t.Id, t.Referencia, t.Tipo, t.Monto, t.Descripcion, t.Fecha, t.Estado }).ToList()
                }).ToList()
            }).FirstOrDefaultAsync(ct);
        if (cliente is null) return NotFound(new { mensaje = "Cliente no encontrado." });
        return Ok(cliente);
    }

    [HttpPost]
    public Task<IActionResult> CrearUno([FromBody] CrearClienteAdminRequest request, CancellationToken ct) => CrearLoteInterno([request], ct);

    [HttpPost("lote")]
    public Task<IActionResult> CrearLote([FromBody] CrearClientesLoteRequest request, CancellationToken ct)
    {
        if (request.Clientes is null || request.Clientes.Count == 0)
            return Task.FromResult<IActionResult>(BadRequest(new { mensaje = "Agrega al menos un cliente." }));
        if (request.Clientes.Count > 100)
            return Task.FromResult<IActionResult>(BadRequest(new { mensaje = "Puedes registrar un máximo de 100 clientes por lote." }));
        return CrearLoteInterno(request.Clientes, ct);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Actualizar(int id, [FromBody] ActualizarClienteAdminRequest request, CancellationToken ct)
    {
        var cliente = await db.Clientes.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (cliente is null) return NotFound(new { mensaje = "Cliente no encontrado." });
        var nombre = (request.Nombre ?? "").Trim();
        var apellido = (request.Apellido ?? "").Trim();
        var cedula = new string((request.Cedula ?? "").Where(char.IsDigit).ToArray());
        if (nombre.Length < 2 || nombre.Length > 80 || apellido.Length < 2 || apellido.Length > 80)
            return BadRequest(new { mensaje = "Nombre y apellido deben tener entre 2 y 80 caracteres." });
        if (cedula.Length != 11) return BadRequest(new { mensaje = "La cédula debe contener 11 dígitos." });
        if (await db.Clientes.AnyAsync(x => x.Id != id && x.Cedula == cedula, ct))
            return Conflict(new { mensaje = "La cédula ya pertenece a otro cliente." });
        cliente.Nombre = nombre; cliente.Apellido = apellido; cliente.Cedula = cedula;
        cliente.Telefono = (request.Telefono ?? "").Trim(); cliente.Direccion = (request.Direccion ?? "").Trim();
        if (!request.Activo && cliente.Activo)
        {
            var cuentas = await db.Cuentas.Where(x => x.ClienteId == id).ToListAsync(ct);
            foreach (var cuenta in cuentas) cuenta.Activa = false;
        }
        else if (request.Activo && !cliente.Activo)
        {
            // Reactivar cliente no reactiva automáticamente cuentas: requiere revisión administrativa.
        }
        cliente.Activo = request.Activo;
        await db.SaveChangesAsync(ct);
        return Ok(new { mensaje = "Los datos del cliente se actualizaron correctamente." });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Eliminar(int id, CancellationToken ct)
    {
        var cliente = await db.Clientes.Include(x => x.Cuentas).FirstOrDefaultAsync(x => x.Id == id, ct);
        if (cliente is null) return NotFound(new { mensaje = "Cliente no encontrado." });
        if (cliente.Cuentas.Count > 0)
        {
            cliente.Activo = false;
            foreach (var cuenta in cliente.Cuentas) cuenta.Activa = false;
            await db.SaveChangesAsync(ct);
            return Ok(new { mensaje = "El cliente tiene cuentas o historial financiero. Se desactivó junto con sus cuentas para conservar la trazabilidad; no se borraron sus movimientos." , desactivado = true });
        }
        db.Clientes.Remove(cliente);
        await db.SaveChangesAsync(ct);
        return Ok(new { mensaje = "Cliente eliminado correctamente.", desactivado = false });
    }

    private async Task<IActionResult> CrearLoteInterno(IReadOnlyCollection<CrearClienteAdminRequest> solicitudes, CancellationToken ct)
    {
        var nuevos = new List<Cliente>(); var cedulas = new HashSet<string>(StringComparer.Ordinal);
        foreach (var item in solicitudes)
        {
            var nombre = (item.Nombre ?? "").Trim(); var apellido = (item.Apellido ?? "").Trim();
            var cedula = new string((item.Cedula ?? "").Where(char.IsDigit).ToArray());
            var telefono = (item.Telefono ?? "").Trim(); var direccion = (item.Direccion ?? "").Trim();
            if (nombre.Length < 2 || nombre.Length > 80 || apellido.Length < 2 || apellido.Length > 80)
                return BadRequest(new { mensaje = "Cada cliente debe tener nombre y apellido de 2 a 80 caracteres." });
            if (cedula.Length != 11) return BadRequest(new { mensaje = $"La cédula de {nombre} {apellido} debe contener 11 dígitos." });
            if (!cedulas.Add(cedula)) return BadRequest(new { mensaje = "Hay cédulas repetidas dentro del lote." });
            if (telefono.Length > 20 || direccion.Length > 200) return BadRequest(new { mensaje = "Teléfono o dirección exceden la longitud permitida." });
            nuevos.Add(new Cliente { Nombre = nombre, Apellido = apellido, Cedula = cedula, Telefono = telefono, Direccion = direccion, Activo = true });
        }
        var ids = cedulas.ToArray();
        if (await db.Clientes.AnyAsync(x => ids.Contains(x.Cedula), ct))
            return Conflict(new { mensaje = "Una o varias cédulas ya están registradas. No se guardó el lote." });
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        try { db.Clientes.AddRange(nuevos); await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); }
        catch (DbUpdateException) { await tx.RollbackAsync(ct); return Conflict(new { mensaje = "No se pudo guardar. Verifica las cédulas y la base de datos." }); }
        return Ok(new { mensaje = nuevos.Count == 1 ? "Cliente creado correctamente." : $"Se crearon {nuevos.Count} clientes correctamente.", cantidad = nuevos.Count,
            clientes = nuevos.Select(x => new { x.Id, x.Nombre, x.Apellido, x.Cedula, x.Telefono, x.Direccion, x.Activo }) });
    }
}
