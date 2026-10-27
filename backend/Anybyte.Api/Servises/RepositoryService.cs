using System.Net.Http.Headers;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.DataProtection;

namespace Anybyte.Servises;
public class RepositoryService(IHttpClientFactory factory, IDataProtectionProvider protection) : IRepositoryService
{
    readonly IDataProtector protector = protection.CreateProtector("anybyte.github-token.v1");
    public string Protect(string token) => protector.Protect(token);
    public HttpClient Client(User user)
    {
        var http = factory.CreateClient("github");
        if (user.ProtectedToken != null)
            http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", protector.Unprotect(user.ProtectedToken));
        return http;
    }

    public static string Normalize(string input)
    {
        input = input.Trim().Replace("https://github.com/", "").TrimEnd('/');
        if (!Regex.IsMatch(input, @"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$") || input.Split('/').Any(x => x is "." or ".."))
            throw new ApiException(400, "Укажите owner/repository или ссылку github.com");
        return input;
    }

    public async Task<JsonElement> Get(
        HttpClient http,
        string path,
        CancellationToken ct = default)
    {
        using var response = await http.GetAsync("https://api.github.com/" + path, ct);
        if (!response.IsSuccessStatusCode)
            throw new ApiException(400, response.StatusCode == System.Net.HttpStatusCode.NotFound ? "Репозиторий недоступен. Проверьте установку GitHub App и доступ." : "GitHub отклонил запрос. Проверьте разрешения или повторно привяжите аккаунт.");
        var body = await response.Content.ReadAsStringAsync(ct);
        return JsonDocument.Parse(body).RootElement.Clone();
    }

    public async Task Connect(
        Project project,
        User user,
        string input,
        CancellationToken ct)
    {
        if (user.GitHubId == null || user.ProtectedToken == null)
            throw new ApiException(400, "Для настоящего репозитория привяжите GitHub");
        var repo = Normalize(input);
        using var http = Client(user);
        var data = await Get(http, $"repos/{repo}", ct);
        if (!data.TryGetProperty("permissions", out var permissions) || (!permissions.GetProperty("push").GetBoolean() && !permissions.GetProperty("admin").GetBoolean()))
            throw new ApiException(403, "Нужен доступ владельца или разработчика к репозиторию");
        var branch = data.GetProperty("default_branch").GetString()!;
        var commit = await Get(http, $"repos/{repo}/commits/{Uri.EscapeDataString(branch)}", ct);
        project.Repository = repo;
        project.PrivateRepository = data.GetProperty("private").GetBoolean();
        project.Source = "github";
        project.CommitSha = commit.GetProperty("sha").GetString();
        project.CodeUpdatedAt = data.GetProperty("pushed_at").GetDateTime().ToUniversalTime();
        var langs = await Get(http, $"repos/{repo}/languages", ct);
        var bytes = langs.EnumerateObject().ToDictionary(x => x.Name, x => x.Value.GetInt64());
        project.LanguagesJson = DataJson.Encode(RepositoryInspector.Percent(bytes));
        var zip = await Snapshot(project, user, ct);
        project.StackJson = DataJson.Encode(RepositoryInspector.Inspect(zip).Stack);
    }

    public async Task<byte[]> Snapshot(
        Project project,
        User user,
        CancellationToken ct)
    {
        using var http = Client(user);
        // Re-check access immediately before reading the immutable snapshot.
        await Get(http, $"repos/{Normalize(project.Repository!)}", ct);
        if (project.CommitSha == null || !Regex.IsMatch(project.CommitSha, "^[a-f0-9]{40}$"))
            throw new ApiException(400, "Нет зафиксированного commit SHA");
        using var response = await http.GetAsync($"https://api.github.com/repos/{project.Repository}/zipball/{project.CommitSha}", HttpCompletionOption.ResponseHeadersRead, ct);
        response.EnsureSuccessStatusCode();
        await using var stream = await response.Content.ReadAsStreamAsync(ct);
        return await RepositoryInspector.ReadLimited(stream, 20 * 1024 * 1024, ct);
    }
}
