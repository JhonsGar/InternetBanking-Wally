using System.Security.Cryptography;

namespace InternetBanking.API.Services;

public class AdminCredentialService(IConfiguration configuration)
{
    public bool Validar(string usuario, string contrasena)
    {
        var settings = configuration.GetSection("AdministradorDemo");
        var usuarioConfigurado = settings["Usuario"];
        var saltText = settings["Salt"];
        var hashText = settings["PasswordHash"];
        var iterations = int.TryParse(settings["Iteraciones"], out var configured) ? configured : 310000;

        if (string.IsNullOrWhiteSpace(usuarioConfigurado) ||
            string.IsNullOrWhiteSpace(saltText) ||
            string.IsNullOrWhiteSpace(hashText) ||
            string.IsNullOrWhiteSpace(contrasena) ||
            iterations < 100000)
            return false;

        if (!string.Equals(usuario.Trim(), usuarioConfigurado, StringComparison.OrdinalIgnoreCase))
            return false;

        try
        {
            var salt = Convert.FromBase64String(saltText);
            var expected = Convert.FromBase64String(hashText);
            var actual = Rfc2898DeriveBytes.Pbkdf2(
                contrasena,
                salt,
                iterations,
                HashAlgorithmName.SHA256,
                expected.Length);

            return CryptographicOperations.FixedTimeEquals(actual, expected);
        }
        catch (FormatException)
        {
            return false;
        }
    }
}
