using GestionCommerciale.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GestionCommerciale.Api.Data;

public static class CommerceModelConfiguration
{
    public static void Configure(ModelBuilder mb)
    {
        mb.Entity<ApplicationUser>()
            .Property(user => user.FirstName)
            .HasMaxLength(100);

        mb.Entity<ApplicationUser>()
            .Property(user => user.LastName)
            .HasMaxLength(100);

        mb.Entity<ApplicationUser>()
            .HasIndex(user => user.NormalizedEmail)
            .IsUnique()
            .HasDatabaseName("EmailIndex");

        mb.Entity<Product>().Property(p => p.UnitPriceHT).HasPrecision(18, 2);
        mb.Entity<Product>().HasIndex(p => p.Reference).IsUnique();

        mb.Entity<Order>().Property(o => o.TotalHT).HasPrecision(18, 2);
        mb.Entity<Order>().Property(o => o.TotalTTC).HasPrecision(18, 2);
        mb.Entity<Order>().Property(o => o.Status).HasConversion<string>().HasMaxLength(20);
        mb.Entity<Order>().HasIndex(o => o.OrderNumber).IsUnique();
        mb.Entity<Order>().HasOne(o => o.Client).WithMany(c => c.Orders)
            .HasForeignKey(o => o.ClientId).OnDelete(DeleteBehavior.Restrict);

        mb.Entity<OrderLine>().Property(l => l.UnitPrice).HasPrecision(18, 2);
        mb.Entity<OrderLine>().Property(l => l.LineTotal).HasPrecision(18, 2);
        mb.Entity<OrderLine>().HasOne(l => l.Product).WithMany()
            .HasForeignKey(l => l.ProductId).OnDelete(DeleteBehavior.Restrict);
    }
}
