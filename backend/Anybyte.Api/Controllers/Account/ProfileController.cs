using Anybyte.Contracts;
using Anybyte.Interface;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace Anybyte.Controllers;
[ApiController]
[Route("api/profile")]
public sealed class ProfileController(IProfileService service) : ControllerBase
{
    [HttpPut]
    [Authorize]
    public async Task<IActionResult> Update([FromBody] ProfileRequest request)
    {
        return Ok(await service.UpdateAsync(request));
    }
}
