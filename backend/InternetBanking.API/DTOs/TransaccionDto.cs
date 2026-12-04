namespace InternetBanking.API.DTOs;

public sealed record TransaccionDto(
    long Id,
    string Referencia,
    string Tipo,
    decimal Monto,
    string Descripcion,
    DateTime Fecha,
    string Estado);
