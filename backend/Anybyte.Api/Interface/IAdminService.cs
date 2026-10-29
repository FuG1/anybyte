namespace Anybyte.Interface;
public interface IAdminService
{
    Task<object> GetAsync();
    Task ReviewProjectAsync(Guid id, ReviewRequest request);
    Task ToggleUserBlockAsync(Guid id, ReasonRequest request);
    Task ChangeUserRoleAsync(Guid id, UserRoleRequest request);
    Task ChangePlatformRoleAsync(Guid id, PlatformRoleRequest request);
    Task ResolveReportAsync(Guid id, ReasonRequest request);
    Task CloseSupportAsync(Guid id);
}
