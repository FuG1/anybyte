using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using System.Security.Claims;

namespace Anybyte.Servises;
public sealed class SessionService(
    AppDb db,
    IAccessService access,
    IConfiguration configuration,
    IAntiforgery antiforgery,
    IHttpContextAccessor accessor) : ISessionService
{
    private HttpContext Context => accessor.HttpContext ?? throw new InvalidOperationException("HTTP request is unavailable");

    public async Task<SessionResponse> GetAsync()
    {
        var user = await db.Users.FindAsync(access.UserId);
        return new SessionResponse(user == null ? null : UserMapper.ToResponse(user), antiforgery.GetAndStoreTokens(Context).RequestToken, configuration.GetValue<bool>("Demo:Enabled"), !string.IsNullOrEmpty(configuration["GitHub:ClientId"]), configuration.GetValue<bool>("AI:Enabled") && !string.IsNullOrEmpty(configuration["AI:ApiKey"]));
    }

    public Task SignInAsync(User user)
    {
        var identity = new ClaimsIdentity(new[] { new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()), new Claim(ClaimTypes.Name, user.Name), new Claim(ClaimTypes.Role, user.Role) }, CookieAuthenticationDefaults.AuthenticationScheme);
        return Context.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, new ClaimsPrincipal(identity), new AuthenticationProperties { IsPersistent = true, ExpiresUtc = DateTimeOffset.UtcNow.AddDays(7) });
    }

    public Task SignOutAsync() => Context.SignOutAsync();
}
