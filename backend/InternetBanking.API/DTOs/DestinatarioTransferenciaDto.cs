namespace InternetBanking.API.DTOs;

public sealed record DestinatarioTransferenciaDto(
    string NombreCompleto,
    string NumeroCuenta,
    string TipoCuenta,
    string Moneda);
