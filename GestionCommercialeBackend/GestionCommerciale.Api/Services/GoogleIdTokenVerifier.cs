using Google.Apis.Auth;

namespace GestionCommerciale.Api.Services;

public sealed record GoogleIdentity(
    string Subject,
    string Email,
    bool EmailVerified,
    string FirstName,
    string LastName);

public interface IGoogleIdTokenVerifier
{
    Task<GoogleIdentity?> VerifyAsync(string credential);
}

public sealed class GoogleIdTokenVerifier : IGoogleIdTokenVerifier
{
    private readonly IConfiguration _configuration;

    public GoogleIdTokenVerifier(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public async Task<GoogleIdentity?> VerifyAsync(string credential)
    {
        var clientId = _configuration["Google:ClientId"];
        if (string.IsNullOrWhiteSpace(clientId))
        {
            return null;
        }

        try
        {
            var payload = await GoogleJsonWebSignature.ValidateAsync(
                credential,
                new GoogleJsonWebSignature.ValidationSettings
                {
                    Audience = new[] { clientId }
                });

            return new GoogleIdentity(
                payload.Subject,
                payload.Email,
                payload.EmailVerified,
                payload.GivenName ?? "",
                payload.FamilyName ?? "");
        }
        catch (InvalidJwtException)
        {
            return null;
        }
    }
}
