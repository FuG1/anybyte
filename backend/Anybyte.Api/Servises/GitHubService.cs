using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;

namespace Anybyte.Servises;
public sealed class GitHubService(
    AppDb db,
    IAccessService access,
    ISessionService session,
    IRepositoryService repos,
    IConfiguration config,
    Microsoft.AspNetCore.DataProtection.IDataProtectionProvider dp,
    IHttpClientFactory factory,
    IWebHostEnvironment environment,
    IHttpContextAccessor accessor) : IGitHubService
{
    private bool demo => config.GetValue<bool>("Demo:Enabled");

    public string GetAuthorizationUrl()
    {
        var context = accessor.HttpContext ?? throw new InvalidOperationException("HTTP request is unavailable");
        var client = config["GitHub:ClientId"];
        if (string.IsNullOrEmpty(client))
            throw new ApiException(503, "Сначала настройте GitHub App на сервере");
        var state = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        var uid = access.UserId;
        var value = dp.CreateProtector("github-state").Protect(DataJson.Encode(new { state, userId = uid, expires = DateTime.UtcNow.AddMinutes(10) }));
        context.Response.Cookies.Append("anybyte.github.state", value, new CookieOptions { HttpOnly = true, SameSite = SameSiteMode.Lax, Secure = !environment.IsDevelopment(), MaxAge = TimeSpan.FromMinutes(10) });
        return "https://github.com/login/oauth/authorize?client_id=" + Uri.EscapeDataString(client) + "&redirect_uri=" + Uri.EscapeDataString(config["GitHub:CallbackUrl"]!) + "&state=" + state;
    }

    public async Task<string> CompleteAuthorizationAsync()
    {
        var context = accessor.HttpContext ?? throw new InvalidOperationException("HTTP request is unavailable");
        var cookie = context.Request.Cookies["anybyte.github.state"];
        context.Response.Cookies.Delete("anybyte.github.state");
        if (cookie == null)
            throw new ApiException(400, "OAuth-сессия истекла");
        JsonElement state;
        try
        {
            state = JsonDocument.Parse(dp.CreateProtector("github-state").Unprotect(cookie)).RootElement.Clone();
        }
        catch
        {
            throw new ApiException(400, "Недопустимый state");
        }

        if (state.GetProperty("state").GetString() != context.Request.Query["state"] || state.GetProperty("expires").GetDateTime() < DateTime.UtcNow)
            throw new ApiException(400, "Недопустимый OAuth state");
        var linkId = state.GetProperty("userId").GetGuid();
        if (linkId != Guid.Empty && linkId != access.UserId)
            throw new ApiException(403, "Сессия привязки изменилась");
        var code = context.Request.Query["code"].ToString();
        if (code.Length == 0 || code.Length > 1000)
            throw new ApiException(400, "GitHub не вернул код авторизации");
        using var http = factory.CreateClient();
        http.DefaultRequestHeaders.Accept.ParseAdd("application/json");
        using var res = await http.PostAsync("https://github.com/login/oauth/access_token", new FormUrlEncodedContent(new Dictionary<string, string> { { "client_id", config["GitHub:ClientId"]! }, { "client_secret", config["GitHub:ClientSecret"]! }, { "code", code }, { "redirect_uri", config["GitHub:CallbackUrl"]! } }));
        var tokenData = await res.Content.ReadFromJsonAsync<JsonElement>();
        if (!tokenData.TryGetProperty("access_token", out var tok))
            throw new ApiException(400, "Не удалось авторизоваться через GitHub");
        var token = tok.GetString()!;
        var temp = new User
        {
            ProtectedToken = repos.Protect(token)
        };
        using var gh = repos.Client(temp);
        var github = await repos.Get(gh, "user");
        var gid = github.GetProperty("id").ToString();
        var login = github.GetProperty("login").GetString()!;
        var linked = await db.Users.SingleOrDefaultAsync(x => x.GitHubId == gid);
        User user;
        if (linkId != Guid.Empty)
        {
            user = await db.Users.FindAsync(linkId) ?? throw new ApiException(401, "Сессия истекла");
            if (linked != null && linked.Id != user.Id)
                throw new ApiException(409, "GitHub уже связан с другим аккаунтом");
        }
        else
        {
            user = linked ?? new User
            {
                Name = github.TryGetProperty("name", out var name) && name.ValueKind == JsonValueKind.String ? name.GetString()! : login,
                Email = $"github-{gid}@users.anybyte.local"};
            if (linked == null)
                db.Users.Add(user);
        }

        if (user.Blocked)
            throw new ApiException(403, "Аккаунт заблокирован");
        user.GitHubId = gid;
        user.GitHubLogin = login;
        user.ProtectedToken = repos.Protect(token);
        user.DemoGitHub = false;
        await db.SaveChangesAsync();
        await session.SignInAsync(user);
        return config["App:Origin"] + "/profile?github=connected";
    }

    public async Task<object> GetRepositoriesAsync()
    {
        var user = await access.GetCurrentUserAsync();
        if (user.ProtectedToken == null)
            throw new ApiException(400, "Привяжите GitHub App");
        using var http = repos.Client(user);
        var installations = await repos.Get(http, "user/installations");
        var result = new List<object>();
        foreach (var installation in installations.GetProperty("installations").EnumerateArray().Take(20))
        {
            var data = await repos.Get(http, $"user/installations/{installation.GetProperty("id")}/repositories?per_page=100");
            foreach (var repo in data.GetProperty("repositories").EnumerateArray())
                result.Add(new { name = repo.GetProperty("full_name").GetString(), @private = repo.GetProperty("private").GetBoolean() });
        }

        return result;
    }

    public async Task LinkDemoAsync()
    {
        if (!demo)
            throw new ApiException(404, "Не найдено");
        var user = await access.GetCurrentUserAsync();
        if (user.GitHubId == null)
        {
            user.DemoGitHub = true;
            user.GitHubLogin = "demo-developer";
        }

        await db.SaveChangesAsync();
        return;
    }
}
