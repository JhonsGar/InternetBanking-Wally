using System.ComponentModel.DataAnnotations;

namespace InternetBanking.API.DTOs;

public sealed class CrearClienteAdminRequest
{
    [Required, StringLength(80, MinimumLength = 2)]
    public string Nombre { get; set; } = string.Empty;

    [Required, StringLength(80, MinimumLength = 2)]
    public string Apellido { get; set; } = string.Empty;

    [Required]
    public string Cedula { get; set; } = string.Empty;

    [StringLength(20)]
    public string Telefono { get; set; } = string.Empty;

    [StringLength(200)]
    public string Direccion { get; set; } = string.Empty;
}

public sealed class CrearClientesLoteRequest
{
    [Required]
    public List<CrearClienteAdminRequest> Clientes { get; set; } = [];
}
