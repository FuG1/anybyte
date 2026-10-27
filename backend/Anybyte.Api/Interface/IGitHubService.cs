namespace Anybyte.Interface;
public interface IGitHubService
{
    string GetAuthorizationUrl();
    Task<string> CompleteAuthorizationAsync();
    Task<object> GetRepositoriesAsync();
    Task LinkDemoAsync();
}
