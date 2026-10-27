namespace Anybyte.Interface;
public interface IAuthService
{
    Task<UserResponse> RegisterAsync(RegisterRequest request);
    Task<UserResponse> LoginAsync(LoginRequest request);
    Task<UserResponse> LoginDemoAsync(string persona);
    Task LogoutAsync();
}
