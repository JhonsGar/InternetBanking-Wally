using InternetBanking.API.Models;
using Microsoft.EntityFrameworkCore;

namespace InternetBanking.API.Data;

public class BankDbContext(DbContextOptions<BankDbContext> options) : DbContext(options)
{
    public DbSet<Cliente> Clientes => Set<Cliente>();
    public DbSet<Cuenta> Cuentas => Set<Cuenta>();
    public DbSet<Transaccion> Transacciones => Set<Transaccion>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Cliente>(entity =>
        {
            entity.ToTable("Clientes");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Nombre).HasMaxLength(80).IsRequired();
            entity.Property(x => x.Apellido).HasMaxLength(80).IsRequired();
            entity.Property(x => x.Cedula).HasMaxLength(13).IsRequired();
            entity.Property(x => x.Activo).HasDefaultValue(true);
            entity.Property(x => x.Telefono).HasMaxLength(20);
            entity.Property(x => x.Direccion).HasMaxLength(200);
            entity.HasIndex(x => x.Cedula).IsUnique();
        });

        modelBuilder.Entity<Cuenta>(entity =>
        {
            entity.ToTable("Cuentas");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.NumeroCuenta).HasMaxLength(30).IsRequired();
            entity.Property(x => x.TipoCuenta).HasMaxLength(20).IsRequired();
            entity.Property(x => x.Moneda).HasMaxLength(3).IsRequired();
            entity.Property(x => x.Activa).HasDefaultValue(true);
            entity.Property(x => x.Saldo).HasPrecision(18, 2);
            entity.HasIndex(x => x.NumeroCuenta).IsUnique();
            entity.HasOne(x => x.Cliente)
                .WithMany(x => x.Cuentas)
                .HasForeignKey(x => x.ClienteId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Transaccion>(entity =>
        {
            entity.ToTable("Transacciones");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Referencia).HasMaxLength(50).IsRequired();
            entity.Property(x => x.Tipo).HasMaxLength(20).IsRequired();
            entity.Property(x => x.Monto).HasPrecision(18, 2);
            entity.Property(x => x.Descripcion).HasMaxLength(180).IsRequired();
            entity.Property(x => x.Estado).HasMaxLength(20).IsRequired();
            entity.HasIndex(x => x.CuentaId);
            entity.HasIndex(x => x.Referencia);
            entity.HasOne(x => x.Cuenta)
                .WithMany(x => x.Transacciones)
                .HasForeignKey(x => x.CuentaId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
