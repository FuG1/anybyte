namespace Anybyte.Contracts;
public record PublicUserResponse(
    Guid Id,
    string Name,
    string Bio,
    string Contacts,
    string? GitHubLogin,
    DateTime CreatedAt);
