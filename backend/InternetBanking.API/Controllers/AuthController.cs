using InternetBanking.API.Data;
using InternetBanking.API.DTOs;
using InternetBanking.API.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InternetBanking.API.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(BankDbContext db, TokenService tokens, AdminCredentialService adminCredentials) : ControllerBase
{
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken cancellationToken)
    {
        var cedula = new string((request.Cedula ?? string.Empty).Where(char.IsDigit).ToArray());
        if (cedula.Length != 11)
            return BadRequest(new { mensaje = "Introduce una cédula dominicana válida de 11 dígitos." });

        var cliente = await db.Clientes.AsNoTracking()
            .SingleOrDefaultAsync(x => x.Cedula.Replace("-", "").Replace(" ", "") == cedula && x.Activo, cancellationToken);

        if (cliente is null)
            return Unauthorized(new { mensaje = "No existe un cliente activo con esa cédula." });

        return Ok(new
        {
            token = tokens.CrearToken(cliente),
            cliente = new
            {
                cliente.Id,
                cliente.Nombre,
                cliente.Apellido,
                cedula = FormatearCedula(cliente.Cedula)
            }
        });
    }

    [HttpPost("admin-login")]
    public IActionResult AdminLogin([FromBody] AdminLoginRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Usuario) || string.IsNullOrWhiteSpace(request.Contrasena) ||
            !adminCredentials.Validar(request.Usuario, request.Contrasena))
            return Unauthorized(new { mensaje = "Usuario o contraseña de administrador incorrectos." });

        var usuario = request.Usuario.Trim();
        return Ok(new
        {
            token = tokens.CrearTokenAdministrador(usuario),
            rol = "Administrador",
            administrador = new { usuario }
        });
    }

    private static string FormatearCedula(string cedula) =>
        cedula.Length == 11 ? $"{cedula[..3]}-{cedula.Substring(3, 7)}-{cedula[^1]}" : cedula;
}
