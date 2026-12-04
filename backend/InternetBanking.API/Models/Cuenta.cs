namespace InternetBanking.API.Models;

public class Cuenta
{
    public int Id { get; set; }
    public string NumeroCuenta { get; set; } = string.Empty;
    public decimal Saldo { get; set; }
    public string TipoCuenta { get; set; } = "Ahorros";
    public string Moneda { get; set; } = "DOP";
    public bool Activa { get; set; } = true;
    public int ClienteId { get; set; }
    public Cliente? Cliente { get; set; }
    public List<Transaccion> Transacciones { get; set; } = [];
}
