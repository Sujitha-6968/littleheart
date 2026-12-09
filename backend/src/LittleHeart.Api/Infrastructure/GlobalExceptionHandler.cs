using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LittleHeart.Api.Infrastructure;

/// <summary>
/// One place that turns exceptions into RFC 7807 problem responses, so controllers stay free
/// of try/catch and the client always receives the same error shape.
/// </summary>
public sealed class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken ct)
    {
        var (status, title) = exception switch
        {
            DbUpdateException => (StatusCodes.Status409Conflict, "The change conflicts with existing data."),
            BadHttpRequestException => (StatusCodes.Status400BadRequest, "The request could not be read."),
            _ => (StatusCodes.Status500InternalServerError, "Something went wrong on the server."),
        };

        if (status >= 500)
            logger.LogError(exception, "Unhandled exception for {Path}", context.Request.Path);
        else
            logger.LogWarning(exception, "Request failed with {Status} for {Path}", status, context.Request.Path);

        context.Response.StatusCode = status;
        await context.Response.WriteAsJsonAsync(
            new ProblemDetails { Status = status, Title = title, Instance = context.Request.Path }, ct);
        return true;
    }
}
