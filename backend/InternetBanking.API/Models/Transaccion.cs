namespace InternetBanking.API.Models;

public class Transaccion
{
    public long Id { get; set; }
    public int CuentaId { get; set; }
    public Cuenta? Cuenta { get; set; }
    public int? CuentaDestinoId { get; set; }
    public string Referencia { get; set; } = string.Empty;
    // Crédito = entrada; Débito = salida.
    public string Tipo { get; set; } = string.Empty;
    // El monto se guarda como valor positivo; el tipo indica el sentido.
    public decimal Monto { get; set; }
    public string Descripcion { get; set; } = string.Empty;
    public DateTime Fecha { get; set; } = DateTime.UtcNow;
    public string Estado { get; set; } = "Completada";
}
