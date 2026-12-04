using Microsoft.Extensions.Configuration;
using Npgsql;

namespace GestionCommerciale.Api.Data;

public static class PostgreSqlConnectionStringResolver
{
    public static string? Resolve(IConfiguration configuration)
    {
        var value = configuration.GetConnectionString("Default");
        if (string.IsNullOrWhiteSpace(value))
        {
            value = configuration["DATABASE_URL"];
        }

        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        if (!Uri.TryCreate(value, UriKind.Absolute, out var databaseUri) ||
            (databaseUri.Scheme != "postgres" && databaseUri.Scheme != "postgresql"))
        {
            return value;
        }

        var separator = databaseUri.UserInfo.IndexOf(':');
        if (separator <= 0 || string.IsNullOrWhiteSpace(databaseUri.Host))
        {
            throw new InvalidOperationException("DATABASE_URL n'est pas une URL PostgreSQL valide.");
        }

        var database = Uri.UnescapeDataString(databaseUri.AbsolutePath.TrimStart('/'));
        if (string.IsNullOrWhiteSpace(database))
        {
            throw new InvalidOperationException("DATABASE_URL ne contient pas de nom de base de données.");
        }

        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = databaseUri.Host,
            Port = databaseUri.IsDefaultPort ? 5432 : databaseUri.Port,
            Database = database,
            Username = Uri.UnescapeDataString(databaseUri.UserInfo[..separator]),
            Password = Uri.UnescapeDataString(databaseUri.UserInfo[(separator + 1)..]),
            SslMode = SslMode.Require
        };

        return builder.ConnectionString;
    }
}
