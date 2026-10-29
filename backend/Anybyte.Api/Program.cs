using Anybyte.Hubs;
using Anybyte.Middleware;

var builder = WebApplication.CreateBuilder(args);
builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: false).AddEnvironmentVariables();
Directory.CreateDirectory("App_Data/uploads");
Directory.CreateDirectory("App_Data/keys");
builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = 21 * 1024 * 1024);
builder.Services.AddAnybyte(builder.Configuration, builder.Environment);
var app = builder.Build();
app.UseMiddleware<ApiExceptionMiddleware>();
app.UseForwardedHeaders();
app.UseMiddleware<SecurityHeadersMiddleware>();
app.UseRouting();
app.UseRateLimiter();
app.UseMiddleware<BanExpiryMiddleware>();
app.UseAuthentication();
app.UseMiddleware<AccountBanMiddleware>();
app.UseAuthorization();
app.UseMiddleware<CsrfMiddleware>();
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapControllers();
app.MapHub<ChatHub>("/hubs/chat");
app.MapFallbackToController("{*path:nonfile}", "Index", "Spa");
await using (var scope = app.Services.CreateAsyncScope())
{
    await scope.ServiceProvider.GetRequiredService<IDatabaseInitializer>().InitializeAsync();
}

if (app.Configuration.GetValue<bool>("InitializeOnly"))
{
    Console.WriteLine("Database initialization completed without starting the HTTP server.");
    return;
}
app.Run();
