namespace InternetBanking.API.DTOs;

public sealed record CuentaDto(
    int Id,
    string NumeroCuenta,
    string TipoCuenta,
    string Moneda,
    decimal Saldo,
    bool Activa);
