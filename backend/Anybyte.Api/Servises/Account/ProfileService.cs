using Anybyte.Contracts;
using Anybyte.Data;
using Anybyte.Interface;
using Anybyte.Mappings;
using Anybyte.Validation;
using Microsoft.EntityFrameworkCore;

namespace Anybyte.Servises;
public sealed class ProfileService(AppDb db, IAccessService access) : IProfileService
{
    public async Task<UserResponse> UpdateAsync(ProfileRequest request)
    {
        RequestValidator.Validate(request);
        var user = await access.GetCurrentUserAsync();
        user.Name = request.Name.Trim();
        user.Bio = request.Bio;
        user.Contacts = request.Contacts;
        await db.SaveChangesAsync();
        return UserMapper.ToResponse(user);
    }
}
