
using GestionCommerciale.Api.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace GestionCommerciale.Api.Data;

public class PostgreSqlDbContext : IdentityDbContext<ApplicationUser>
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
        base.OnModelCreating(mb);
        CommerceModelConfiguration.Configure(mb);
    }
}
