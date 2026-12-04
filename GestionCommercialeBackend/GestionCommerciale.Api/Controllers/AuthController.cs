using GestionCommerciale.Api.DTOs;
using GestionCommerciale.Api.Models;
using GestionCommerciale.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace GestionCommerciale.Api.Controllers;

[ApiController]
[Route("api/auth")]
[AllowAnonymous]
public sealed class AuthController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly SignInManager<ApplicationUser> _signInManager;
    private readonly IJwtTokenService _tokenService;
    private readonly IGoogleIdTokenVerifier _googleTokenVerifier;
    private readonly IConfiguration _configuration;
    private readonly ILogger<AuthController> _logger;

    public AuthController(
        UserManager<ApplicationUser> userManager,
        SignInManager<ApplicationUser> signInManager,
        IJwtTokenService tokenService,
        IGoogleIdTokenVerifier googleTokenVerifier,
        IConfiguration configuration,
        ILogger<AuthController> logger)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _tokenService = tokenService;
        _googleTokenVerifier = googleTokenVerifier;
        _configuration = configuration;
        _logger = logger;
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponseDto>> Register(RegisterRequest request)
    {
        var user = new ApplicationUser
        {
            UserName = request.Email.Trim(),
            Email = request.Email.Trim(),
            FirstName = request.FirstName.Trim(),
            LastName = request.LastName.Trim(),
            CreatedAtUtc = DateTime.UtcNow
        };

        var result = await _userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded)
        {
            var errors = result.Errors.Select(error =>
                error.Code.StartsWith("Duplicate", StringComparison.Ordinal)
                    ? "Cette adresse e-mail est déjà utilisée."
                    : error.Description).Distinct().ToArray();

            return BadRequest(new { message = string.Join(" ", errors) });
        }

        var roleResult = await _userManager.AddToRoleAsync(user, IdentityRoleSeeder.UserRole);
        if (!roleResult.Succeeded)
        {
            _logger.LogError("Impossible d'attribuer le rôle de base au nouvel utilisateur {UserId}", user.Id);
            await _userManager.DeleteAsync(user);
            return Problem("Impossible de créer le compte pour le moment.");
        }

        return Ok(await CreateAuthResponseAsync(user));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login(LoginRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email.Trim());
        if (user is null)
        {
            return Unauthorized(new { message = "Adresse e-mail ou mot de passe incorrect." });
        }

        var result = await _signInManager.CheckPasswordSignInAsync(
            user,
            request.Password,
            lockoutOnFailure: true);

        if (!result.Succeeded)
        {
            return Unauthorized(new { message = "Adresse e-mail ou mot de passe incorrect." });
        }

        return Ok(await CreateAuthResponseAsync(user));
    }

    [HttpPost("google")]
    public async Task<ActionResult<AuthResponseDto>> GoogleSignIn(GoogleSignInRequest request)
    {
        if (string.IsNullOrWhiteSpace(_configuration["Google:ClientId"]))
        {
            return StatusCode(
                StatusCodes.Status503ServiceUnavailable,
                new { message = "La connexion Google n'est pas encore configurée." });
        }

        var googleIdentity = await _googleTokenVerifier.VerifyAsync(request.Credential);
        if (googleIdentity is null ||
            !googleIdentity.EmailVerified ||
            string.IsNullOrWhiteSpace(googleIdentity.Subject) ||
            string.IsNullOrWhiteSpace(googleIdentity.Email))
        {
            return Unauthorized(new { message = "Le jeton Google est invalide." });
        }

        var user = await _userManager.FindByLoginAsync("Google", googleIdentity.Subject);
        if (user is null)
        {
            user = await _userManager.FindByEmailAsync(googleIdentity.Email);
            var isNewUser = user is null;

            if (user is null)
            {
                user = new ApplicationUser
                {
                    UserName = googleIdentity.Email,
                    Email = googleIdentity.Email,
                    EmailConfirmed = true,
                    FirstName = googleIdentity.FirstName,
                    LastName = googleIdentity.LastName,
                    CreatedAtUtc = DateTime.UtcNow
                };

                var createResult = await _userManager.CreateAsync(user);
                if (!createResult.Succeeded)
                {
                    _logger.LogWarning(
                        "La création du compte Google a échoué pour l'identifiant fournisseur {ProviderSubject}",
                        googleIdentity.Subject);
                    return Conflict(new { message = "Impossible de créer ce compte Google." });
                }
            }

            var loginResult = await _userManager.AddLoginAsync(
                user,
                new UserLoginInfo("Google", googleIdentity.Subject, "Google"));

            if (!loginResult.Succeeded)
            {
                if (isNewUser)
                {
                    await _userManager.DeleteAsync(user);
                }

                _logger.LogWarning(
                    "L'association du compte Google a échoué pour l'utilisateur {UserId}",
                    user.Id);
                return Conflict(new { message = "Ce compte Google ne peut pas être associé." });
            }

            if (isNewUser)
            {
                var roleResult = await _userManager.AddToRoleAsync(user, IdentityRoleSeeder.UserRole);
                if (!roleResult.Succeeded)
                {
                    await _userManager.DeleteAsync(user);
                    _logger.LogError("Impossible d'attribuer le rôle de base à un compte Google {UserId}", user.Id);
                    return Problem("Impossible de créer le compte pour le moment.");
                }
            }
        }

        return Ok(await CreateAuthResponseAsync(user));
    }

    private async Task<AuthResponseDto> CreateAuthResponseAsync(ApplicationUser user)
    {
        var roles = await _userManager.GetRolesAsync(user);
        var (token, expiresAtUtc) = _tokenService.CreateToken(user, roles);

        return new AuthResponseDto(
            token,
            expiresAtUtc,
            new AuthenticatedUserDto(
                user.Id,
                user.Email ?? "",
                user.FirstName,
                user.LastName,
                roles.ToArray()));
    }
}
