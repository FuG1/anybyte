namespace Anybyte.Contracts;
public record UserResponse(
    Guid Id,
    string Name,
    string Email,
    string Bio,
    string Contacts,
    string Role,
    string? GitHubLogin,
    bool GithubLinked,
    bool DemoGitHub);
