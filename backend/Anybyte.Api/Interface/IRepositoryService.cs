using System.Text.Json;

namespace Anybyte.Interface;
public interface IRepositoryService
{
    string Protect(string token);
    HttpClient Client(User user);
    Task<JsonElement> Get(
        HttpClient http,
        string path,
        CancellationToken ct = default);
    Task Connect(
        Project project,
        User user,
        string input,
        CancellationToken ct);
    Task<byte[]> Snapshot(
        Project project,
        User user,
        CancellationToken ct);
}
