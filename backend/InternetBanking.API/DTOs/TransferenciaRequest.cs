namespace InternetBanking.API.DTOs;

public sealed record TransferenciaRequest(
    int CuentaOrigenId,
    int? CuentaDestinoId,
    decimal Monto,
    string? Descripcion,
    string? CuentaDestinoNumero = null);
