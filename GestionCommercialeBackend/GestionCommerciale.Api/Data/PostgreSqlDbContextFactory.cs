using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace GestionCommerciale.Api.Data;

public sealed class PostgreSqlDbContextFactory
    : IDesignTimeDbContextFactory<PostgreSqlDbContext>
{
    public PostgreSqlDbContext CreateDbContext(string[] args)
    {
        var connectionString =
            Environment.GetEnvironmentVariable("ConnectionStrings__Default")
            ?? "Host=localhost;Database=CommerceDb;Username=postgres;Password=postgres";

        var options = new DbContextOptionsBuilder<PostgreSqlDbContext>()
            .UseNpgsql(connectionString)
            .Options;

        return new PostgreSqlDbContext(options);
    }
}
