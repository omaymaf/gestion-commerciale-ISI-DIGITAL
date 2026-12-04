
using GestionCommerciale.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GestionCommerciale.Api.Data;

public class PostgreSqlDbContext : DbContext
{
    public PostgreSqlDbContext(
        DbContextOptions<PostgreSqlDbContext> options
    ) : base(options)
    {
    }

    public DbSet<Client> Clients => Set<Client>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderLine> OrderLines => Set<OrderLine>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.Entity<Product>()
            .Property(p => p.UnitPriceHT)
            .HasPrecision(18, 2);

        mb.Entity<Product>()
            .HasIndex(p => p.Reference)
            .IsUnique();

        mb.Entity<Order>()
            .Property(o => o.TotalHT)
            .HasPrecision(18, 2);

        mb.Entity<Order>()
            .Property(o => o.TotalTTC)
            .HasPrecision(18, 2);

        mb.Entity<Order>()
            .Property(o => o.Status)
            .HasConversion<string>()
            .HasMaxLength(20);

        mb.Entity<Order>()
            .HasIndex(o => o.OrderNumber)
            .IsUnique();

        mb.Entity<Order>()
            .HasOne(o => o.Client)
            .WithMany(c => c.Orders)
            .HasForeignKey(o => o.ClientId)
            .OnDelete(DeleteBehavior.Restrict);

        mb.Entity<OrderLine>()
            .Property(l => l.UnitPrice)
            .HasPrecision(18, 2);

        mb.Entity<OrderLine>()
            .Property(l => l.LineTotal)
            .HasPrecision(18, 2);

        mb.Entity<OrderLine>()
            .HasOne(l => l.Product)
            .WithMany()
            .HasForeignKey(l => l.ProductId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
