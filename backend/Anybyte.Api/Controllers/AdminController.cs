using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace Anybyte.Controllers;
[ApiController]
[Route("api/admin")]
[Authorize(Roles = "Admin,Moderator")]
public sealed class AdminController(IAdminService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get()
    {
        return Ok(await service.GetAsync());
    }

    [HttpPost("projects/{id:guid}")]
    public async Task<IActionResult> ReviewProject([FromRoute] Guid id, [FromBody] ReviewRequest request)
    {
        await service.ReviewProjectAsync(id, request);
        return Ok();
    }

    [HttpPost("users/{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ToggleUserBlock([FromRoute] Guid id, [FromBody] ReasonRequest request)
    {
        await service.ToggleUserBlockAsync(id, request);
        return Ok();
    }

    [HttpPost("reports/{id:guid}")]
    public async Task<IActionResult> ResolveReport([FromRoute] Guid id, [FromBody] ReasonRequest request)
    {
        await service.ResolveReportAsync(id, request);
        return Ok();
    }

    [HttpPost("support/{id:guid}/close")]
    public async Task<IActionResult> CloseSupport([FromRoute] Guid id)
    {
        await service.CloseSupportAsync(id);
        return Ok();
    }
}
