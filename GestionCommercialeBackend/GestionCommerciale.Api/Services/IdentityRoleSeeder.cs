using Microsoft.AspNetCore.Identity;

namespace GestionCommerciale.Api.Services;

public static class IdentityRoleSeeder
{
    public const string UserRole = "User";
    public const string AdminRole = "Admin";

    public static async Task SeedAsync(IServiceProvider services)
    {
        var roleManager = services.GetRequiredService<RoleManager<IdentityRole>>();

        foreach (var roleName in new[] { UserRole, AdminRole })
        {
            if (await roleManager.RoleExistsAsync(roleName))
            {
                continue;
            }

            var result = await roleManager.CreateAsync(new IdentityRole(roleName));
            if (!result.Succeeded)
            {
                var errors = string.Join(", ", result.Errors.Select(error => error.Code));
                throw new InvalidOperationException(
                    $"Impossible de créer le rôle initial {roleName}: {errors}");
            }
        }
    }
}
