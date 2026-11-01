using Anybyte.Contracts;
using Anybyte.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Anybyte.Controllers;

[ApiController, Route("api/security"), EnableRateLimiting("auth")]
public sealed class AccountSecurityController(IAccountSecurityService service) : ControllerBase
{
    [HttpGet("pending")] public async Task<IActionResult> Pending() => Ok(await service.PendingAsync());
    [HttpPost("confirm")] public async Task<IActionResult> Confirm(EmailCodeRequest request) => Ok(await service.ConfirmAsync(request));
    [HttpPost("resend")] public async Task<IActionResult> Resend() => Ok(await service.ResendAsync());
    [HttpPost("enrol-email")] public async Task<IActionResult> Enrol(ChangeEmailRequest request) => Ok(await service.EnrolEmailAsync(request));
    [Authorize, HttpPost("password")] public async Task<IActionResult> Password(ChangePasswordRequest request) => Ok(await service.ChangePasswordAsync(request));
    [Authorize, HttpPost("email")] public async Task<IActionResult> Email(ChangeEmailRequest request) => Ok(await service.ChangeEmailAsync(request));
}
