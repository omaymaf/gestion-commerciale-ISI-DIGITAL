
using GestionCommerciale.Api.Exceptions;

namespace GestionCommerciale.Api.Middleware;

public class ErrorHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ErrorHandlingMiddleware> _logger;

    public ErrorHandlingMiddleware(
        RequestDelegate next,
        ILogger<ErrorHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (NotFoundException ex)
        {
            _logger.LogWarning(
                ex,
                "Ressource introuvable : {Path}",
                context.Request.Path);

            await Write(context, 404, ex.Message);
        }
        catch (BusinessException ex)
        {
            _logger.LogWarning(
                ex,
                "Erreur métier : {Path}",
                context.Request.Path);

            await Write(context, 400, ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "Erreur interne pendant la requête {Method} {Path}",
                context.Request.Method,
                context.Request.Path);

            await Write(context, 500, "Erreur interne du serveur");
        }
    }

    private static Task Write(
        HttpContext context,
        int status,
        string message)
    {
        context.Response.StatusCode = status;

        return context.Response.WriteAsJsonAsync(
            new { message });
    }
}
