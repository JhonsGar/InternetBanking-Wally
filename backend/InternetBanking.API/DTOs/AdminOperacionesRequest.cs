using System.ComponentModel.DataAnnotations;

namespace InternetBanking.API.DTOs;

public sealed class DepositoAdminRequest
{
    [Required]
    public List<DepositoCuentaAdminRequest> Depositos { get; set; } = [];

    [StringLength(120)]
    public string? Descripcion { get; set; }
}

public sealed class DepositoCuentaAdminRequest
{
    public int CuentaId { get; set; }
    public decimal Monto { get; set; }
}

public sealed class TransferenciaMultipleAdminRequest
{
    public int CuentaOrigenId { get; set; }

    [Required]
    public List<TransferenciaDestinoAdminRequest> Destinos { get; set; } = [];

    [StringLength(120)]
    public string? Descripcion { get; set; }
}

public sealed class TransferenciaDestinoAdminRequest
{
    public int CuentaDestinoId { get; set; }
    public decimal Monto { get; set; }
}

public sealed record CuentaSaldoAdminDto(
    int CuentaId,
    string NumeroCuenta,
    decimal Saldo,
    string Moneda);

public sealed record TotalMonedaAdminDto(string Moneda, decimal MontoTotal);

public sealed record AdminOperacionResultado(
    bool Exito,
    string Mensaje,
    string? Referencia = null,
    int CantidadOperaciones = 0,
    IReadOnlyList<TotalMonedaAdminDto>? TotalesPorMoneda = null,
    IReadOnlyList<CuentaSaldoAdminDto>? CuentasActualizadas = null);
