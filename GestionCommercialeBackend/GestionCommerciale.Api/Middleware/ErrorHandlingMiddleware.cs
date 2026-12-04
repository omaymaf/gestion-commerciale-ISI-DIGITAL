using GestionCommerciale.Api.Exceptions;

namespace GestionCommerciale.Api.Middleware;

public class ErrorHandlingMiddleware
{
    private readonly RequestDelegate _next;
    public ErrorHandlingMiddleware(RequestDelegate next) => _next = next;

    public async Task InvokeAsync(HttpContext context)
    {
        try { await _next(context); }
        catch (NotFoundException ex) { await Write(context, 404, ex.Message); }
        catch (BusinessException ex) { await Write(context, 400, ex.Message); }
        catch (Exception) { await Write(context, 500, "Erreur interne du serveur"); }
    }

    private static Task Write(HttpContext context, int status, string message)
    {
        context.Response.StatusCode = status;
        return context.Response.WriteAsJsonAsync(new { message });
    }
}
