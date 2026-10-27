namespace Anybyte.Interface;
public interface ISessionService
{
    Task<SessionResponse> GetAsync();
    Task SignInAsync(User user);
    Task SignOutAsync();
}
