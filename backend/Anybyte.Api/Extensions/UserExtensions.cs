namespace Anybyte.Extensions;
public static class UserExtensions
{
    public static bool Staff(this User user) => user.Role is "Admin" or "Moderator";
}
