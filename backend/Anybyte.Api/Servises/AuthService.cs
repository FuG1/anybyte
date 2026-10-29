using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;

namespace Anybyte.Servises;
public sealed class AuthService(
    AppDb db,
    ISessionService session,
    IUserBanService bans,
    IConfiguration config) : IAuthService
{
    private bool demo => config.GetValue<bool>("Demo:Enabled");

    public async Task<UserResponse> RegisterAsync(RegisterRequest request)
    {
        RequestValidator.Validate(request);
        var email = request.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(x => x.Email == email))
            throw new ApiException(409, "Этот email уже зарегистрирован");
        var user = new User
        {
            Email = email,
            Name = request.Name.Trim()
        };
        user.PasswordHash = new PasswordHasher<User>().HashPassword(user, request.Password);
        db.Users.Add(user);
        await db.SaveChangesAsync();
        await session.SignInAsync(user);
        return UserMapper.ToResponse(user);
    }

    public async Task<UserResponse> LoginAsync(LoginRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Email) || request.Password == null || request.Password.Length > 128)
            throw new ApiException(400, "Введите email и пароль");
        var user = await db.Users.SingleOrDefaultAsync(x => x.Email == request.Email.Trim().ToLowerInvariant());
        if (user == null || string.IsNullOrEmpty(user.PasswordHash) || new PasswordHasher<User>().VerifyHashedPassword(user, user.PasswordHash, request.Password) == PasswordVerificationResult.Failed)
            throw new ApiException(401, "Неверный email или пароль");
        await session.SignInAsync(user);
        return UserMapper.ToResponse(user, await bans.GetAsync(user));
    }

    public async Task<UserResponse> LoginDemoAsync(string persona)
    {
        if (!demo)
            throw new ApiException(404, "Не найдено");
        var email = persona switch
        {
            "seller" => "seller@anybyte.demo",
            "buyer" => "buyer@anybyte.demo",
            "admin" => "admin@anybyte.demo",
            "moderator" => "moderator@anybyte.demo",
            _ => throw new ApiException(400, "Неизвестная роль")};
        var user = await db.Users.SingleAsync(x => x.Email == email);
        await session.SignInAsync(user);
        return UserMapper.ToResponse(user, await bans.GetAsync(user));
    }

    public async Task LogoutAsync()
    {
        await session.SignOutAsync();
        return;
    }
}
