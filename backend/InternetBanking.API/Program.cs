using System.Text;
using InternetBanking.API.Data;
using InternetBanking.API.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// ==========================================
// CONFIGURACIÓN DEL PUERTO PARA RENDER
// ==========================================
var port = Environment.GetEnvironmentVariable("PORT") ?? "8080";
builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

// 1. Conexión a SQL Server 2025 mediante Entity Framework Core
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException("No se configuró ConnectionStrings:DefaultConnection.");

builder.Services.AddDbContext<BankDbContext>(options =>
    options.UseSqlServer(connectionString));

// 2. Servicios de la aplicación
builder.Services.AddScoped<TokenService>();
builder.Services.AddScoped<AdminCredentialService>();
builder.Services.AddScoped<TransferenciaService>();
builder.Services.AddScoped<AdminOperacionesService>();
builder.Services.AddScoped<AdminCuentasService>();

// 3. Autenticación JWT
var jwt = builder.Configuration.GetSection("Jwt");
var jwtKey = jwt["Key"] ?? throw new InvalidOperationException("Falta Jwt:Key.");
if (Encoding.UTF8.GetByteCount(jwtKey) < 32)
    throw new InvalidOperationException("Jwt:Key debe tener al menos 32 bytes.");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwt["Issuer"],
            ValidateAudience = true,
            ValidAudience = jwt["Audience"],
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateLifetime = true,
            RoleClaimType = System.Security.Claims.ClaimTypes.Role,
            ClockSkew = TimeSpan.FromSeconds(30)
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// 4. Configuración de CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("React", policy => policy
        // IMPORTANTE: Aquí deberás agregar la URL de tu frontend en Netlify cuando la tengas.
        // Ejemplo: "https://tu-app.netlify.app"
        .WithOrigins("http://localhost:5173", "http://127.0.0.1:5173") 
        .AllowAnyHeader()
        .AllowAnyMethod());
});

var app = builder.Build();

// ==========================================
// CREACIÓN AUTOMÁTICA DE BASE DE DATOS Y TABLAS
// ==========================================
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<BankDbContext>();
    // Esto crea la base de datos automáticamente basada en tus modelos de C# si no existe
    await db.Database.EnsureCreatedAsync();
}

// Nota: Como en Render el entorno será "Production", Swagger no cargará por defecto.
// Si quieres probar Swagger en internet, puedes quitar el "if" y dejar solo app.UseSwagger();
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("React");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.MapGet("/", () => Results.Ok(new
{
    aplicacion = "InternetBanking API",
    estado = "Funcionando",
    baseDeDatos = "Microsoft SQL Server 2025 (Automática)",
    documentacion = "/swagger"
}));

app.Run();