using Anybyte.Contracts;
namespace Anybyte.Interface;
public interface IProfileService
{
    Task<UserResponse> UpdateAsync(ProfileRequest request);
}
