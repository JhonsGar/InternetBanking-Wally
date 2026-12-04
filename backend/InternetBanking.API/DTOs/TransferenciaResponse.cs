namespace InternetBanking.API.DTOs;

public sealed record TransferenciaResponse(
    bool Exito,
    string Mensaje,
    string? Referencia = null,
    decimal? SaldoOrigen = null,
    decimal? SaldoDestino = null);
