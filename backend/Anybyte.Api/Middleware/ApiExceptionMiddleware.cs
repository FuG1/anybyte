using Microsoft.AspNetCore.Antiforgery;

namespace Anybyte.Middleware;
public sealed class ApiExceptionMiddleware(RequestDelegate next, ILogger<ApiExceptionMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (ApiException exception)
        {
            await WriteErrorAsync(context, exception.Status, exception.Message);
        }
        catch (AntiforgeryValidationException)
        {
            await WriteErrorAsync(context, 400, "Сессия формы устарела. Обновите страницу.");
        }
        catch (BadHttpRequestException)
        {
            await WriteErrorAsync(context, 400, "Некорректный запрос или превышен размер файла");
        }
        catch (Exception exception)
        {
            logger.LogError("Request failed: {Type}", exception.GetType().Name);
            await WriteErrorAsync(context, 500, "Не удалось выполнить запрос. Повторите попытку.");
        }
    }

    private static async Task WriteErrorAsync(
        HttpContext context,
        int status,
        string message)
    {
        if (context.Response.HasStarted)
            return;
        context.Response.StatusCode = status;
        await context.Response.WriteAsJsonAsync(new { error = message });
    }
}
