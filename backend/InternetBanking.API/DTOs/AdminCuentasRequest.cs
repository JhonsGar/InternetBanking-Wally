using System.ComponentModel.DataAnnotations;

namespace InternetBanking.API.DTOs;

public sealed class CrearCuentaAdminRequest
{
    [Range(1, int.MaxValue)]
    public int ClienteId { get; set; }

    [Required, RegularExpression("^(Ahorros|Corriente)$", ErrorMessage = "El tipo de cuenta debe ser Ahorros o Corriente.")]
    public string TipoCuenta { get; set; } = "Ahorros";

    [Required, RegularExpression("^(DOP|USD|EUR)$", ErrorMessage = "La moneda debe ser DOP, USD o EUR.")]
    public string Moneda { get; set; } = "DOP";
}

public sealed class CrearCuentasAdminLoteRequest
{
    [Required]
    public List<CrearCuentaAdminRequest> Cuentas { get; set; } = [];
}

public sealed record CuentaAdminCreadaDto(
    int Id,
    int ClienteId,
    string ClienteNombre,
    string Cedula,
    string NumeroCuenta,
    string TipoCuenta,
    string Moneda,
    decimal Saldo,
    bool Activa);

public sealed record CrearCuentasAdminResultado(
    bool Exito,
    string Mensaje,
    int Cantidad,
    IReadOnlyList<CuentaAdminCreadaDto>? Cuentas = null);
