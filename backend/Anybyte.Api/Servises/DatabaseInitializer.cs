using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Anybyte.Servises;
public sealed class DatabaseInitializer(AppDb db, IConfiguration configuration) : IDatabaseInitializer
{
    public async Task InitializeAsync()
    {
        var demo = configuration.GetValue<bool>("Demo:Enabled");
        await Seed.Run(db, demo);
        var email = configuration["BootstrapAdmin:Email"];
        var password = configuration["BootstrapAdmin:Password"];
        if (demo || string.IsNullOrEmpty(email) || string.IsNullOrEmpty(password) || await db.Users.AnyAsync(user => user.Role == "Admin"))
            return;
        if (password.Length < 16)
            throw new InvalidOperationException("Bootstrap admin password must have at least 16 characters");
        var administrator = new User
        {
            Email = email.Trim().ToLowerInvariant(),
            Name = "Администратор",
            Role = "Admin"
        };
        administrator.PasswordHash = new PasswordHasher<User>().HashPassword(administrator, password);
        db.Users.Add(administrator);
        await db.SaveChangesAsync();
    }
}
