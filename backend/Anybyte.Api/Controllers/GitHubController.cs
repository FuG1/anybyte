using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;

namespace Anybyte.Controllers;
[ApiController]
[Route("api/github")]
public sealed class GitHubController(IGitHubService service) : ControllerBase
{
    [HttpGet("start")]
    [EnableRateLimiting("auth")]
    public IActionResult StartAuthorization()
    {
        return Redirect(service.GetAuthorizationUrl());
    }

    [HttpGet("callback")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> CompleteAuthorization()
    {
        return Redirect(await service.CompleteAuthorizationAsync());
    }

    [HttpGet("repositories")]
    [Authorize]
    public async Task<IActionResult> GetRepositories()
    {
        return Ok(await service.GetRepositoriesAsync());
    }

    [HttpPost("demo-link")]
    [Authorize]
    public async Task<IActionResult> LinkDemo()
    {
        await service.LinkDemoAsync();
        return Ok();
    }
}
