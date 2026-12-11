using Anybyte.Configuration;
using Anybyte.Servises;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using System.Diagnostics;
using System.IO.Compression;
using System.Text;
using System.Text.Json;

namespace Anybyte.GitHub.Tests;

public static class SelectelProbe
{
    public static async Task RunAsync(string repositoryRoot, bool large = false, bool representative = false, bool directNetwork = false, string? archivePath = null)
    {
        var config = new ConfigurationBuilder().SetBasePath(Path.Combine(repositoryRoot, "backend/Anybyte.Api"))
            .AddJsonFile("appsettings.json").AddJsonFile("appsettings.Local.json", optional: true).AddEnvironmentVariables().Build();
        var options = config.GetSection("AI").Get<AiAuditOptions>() ?? new();
        if (!options.IsConfigured) { Console.WriteLine("Selectel probe: provider, key or model not configured."); Environment.ExitCode = 1; return; }
        // One bounded live request, using ONLY this artificial example, never project/user files.
        options.MaxRequests = large ? 3 : 1;
        options.MaxOutputTokens = large || representative ? options.OutputLimit : 4096;
        if (archivePath != null) { options.MaxRequests = 8; options.MaxSourceCharacters = 320000; options.MaxBatchCharacters = 40000; options.MaxOutputTokens = 16384; }
        using var output = new MemoryStream();
        using (var zip = new ZipArchive(output, ZipArchiveMode.Create, true))
        {
            if (large || representative)
            {
                for (var i = 0; i < (large ? 24 : 8); i++)
                {
                    using var sample = new StreamWriter(zip.CreateEntry($"example/Controllers/Project{i:00}.cs").Open(), new UTF8Encoding(false));
                    sample.WriteLine($"namespace ArtificialAudit.Sample{i};\npublic sealed class ProjectController{i}\n{{");
                    sample.WriteLine("public string Read(string projectId) => System.IO.File.ReadAllText(\"/srv/projects/\" + projectId + \".json\");");
                    sample.WriteLine("public int Add(int value) { var total = value + 1; return total; }");
                    for (var j = 0; j < 17; j++) sample.WriteLine($"public int Calculate{j}(int value) => checked(value + {j}); // Artificial helper for sample {i}.");
                    sample.WriteLine("}");
                }
            }
            else
            {
                using var writer = new StreamWriter(zip.CreateEntry("example/ProjectController.cs").Open(), new UTF8Encoding(false));
                writer.Write("""
                    public string ReadProject(string projectId)
                    {
                        return System.IO.File.ReadAllText("/srv/projects/" + projectId + ".json");
                    }
                    """);
            }
        }
        var data = archivePath == null ? output.ToArray() : await File.ReadAllBytesAsync(archivePath);
        var reportDirectory = Path.Combine(repositoryRoot, "artifacts", "selectel-probes", DateTime.UtcNow.ToString("yyyyMMdd-HHmmss-fff"));
        Directory.CreateDirectory(reportDirectory);
        var services = new ServiceCollection();
        var httpBuilder = services.AddHttpClient("ai-audit", client => client.Timeout = Timeout.InfiniteTimeSpan)
            .AddHttpMessageHandler(() => new ProbeStatusHandler(reportDirectory));
        if (directNetwork) httpBuilder.ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { UseProxy = false });
        await using var provider = services.BuildServiceProvider();
        var service = new CodeAuditService(provider.GetRequiredService<IHttpClientFactory>(), Options.Create(options));
        Console.WriteLine($"Live Selectel probe: {(archivePath != null ? "authorized public project archive" : large ? "24 artificial code files" : representative ? "8 artificial code files" : "one artificial code example")}, at most {options.MaxRequests} requests, output limit {options.MaxOutputTokens} tokens per request, reasoning {options.Effort}. Model: " + options.Model);
        var elapsed = Stopwatch.StartNew();
        if (archivePath != null) Console.WriteLine("Authorized public archive: " + Path.GetFileName(archivePath));
        var result = await service.AnalyzeAsync(RepositoryCodeReader.Read(data, options), RepositoryInspector.Inspect(data), default);
        Console.WriteLine(JsonSerializer.Serialize(new { result.Status, result.CompletedBatches, FindingCount = result.Findings.Length,
            result.TotalBatches, result.ReviewedFiles, result.ReviewedCharacters, result.RejectedFindings, result.ReasoningCharacters, ElapsedSeconds = Math.Round(elapsed.Elapsed.TotalSeconds, 1), result.Errors }));
        await File.WriteAllBytesAsync(Path.Combine(reportDirectory, "artificial-source.zip"), data);
        await File.WriteAllTextAsync(Path.Combine(reportDirectory, "report.json"), JsonSerializer.Serialize(result,
            new JsonSerializerOptions { WriteIndented = true, Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping }));
        Console.WriteLine("Validated report and artificial source: " + reportDirectory);
        // A partial response is useful evidence, but must not pass the live acceptance check.
        if (result.Status != "completed") Environment.ExitCode = 1;
    }

    private sealed class ProbeStatusHandler(string reportDirectory) : DelegatingHandler
    {
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            var requestId = Guid.NewGuid().ToString("N");
            // Diagnostic probe only: request usage, then buffer the bounded synthetic response.
            var body = System.Text.Json.Nodes.JsonNode.Parse(await request.Content!.ReadAsStringAsync(ct))!;
            body["stream_options"] = new System.Text.Json.Nodes.JsonObject { ["include_usage"] = true };
            request.Content = new StringContent(body.ToJsonString(), Encoding.UTF8, "application/json");
            var response = await base.SendAsync(request, ct);
            // Never print credentials, request bodies, provider bodies or reasoning text.
            Console.WriteLine("Selectel HTTP status: " + (int)response.StatusCode);
            if (response.IsSuccessStatusCode)
            {
                var contentType = response.Content.Headers.ContentType?.ToString();
                var bytes = await RepositoryInspector.ReadLimited(await response.Content.ReadAsStreamAsync(ct), 24 * 1024 * 1024, ct);
                var final = new StringBuilder();
                foreach (var line in Encoding.UTF8.GetString(bytes).Split('\n'))
                {
                    if (!line.StartsWith("data:")) continue;
                    var json = line[5..].Trim();
                    if (json == "[DONE]" || json.Length == 0) continue;
                    using var frame = JsonDocument.Parse(json);
                    if (frame.RootElement.TryGetProperty("usage", out var usage) && usage.ValueKind == JsonValueKind.Object)
                        await File.WriteAllTextAsync(Path.Combine(reportDirectory, $"usage-{requestId}.json"), usage.GetRawText(), ct);
                    if (frame.RootElement.TryGetProperty("choices", out var choices))
                        foreach (var choice in choices.EnumerateArray())
                            if (choice.TryGetProperty("delta", out var delta) && delta.TryGetProperty("content", out var text) && text.ValueKind == JsonValueKind.String)
                                final.Append(text.GetString());
                }
                // Only final answer content from artificial source, never reasoning_content.
                await File.WriteAllTextAsync(Path.Combine(reportDirectory, "provider-final.txt"), final.ToString(), ct);
                response.Content.Dispose();
                response.Content = new ByteArrayContent(bytes);
                if (contentType != null) response.Content.Headers.TryAddWithoutValidation("Content-Type", contentType);
            }
            return response;
        }
    }
}
