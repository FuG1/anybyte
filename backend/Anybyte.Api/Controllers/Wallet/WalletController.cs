using Anybyte.Contracts;
using Anybyte.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Anybyte.Controllers;

[ApiController, Authorize, Route("api/wallet")]
public sealed class WalletController(IWalletService service, Anybyte.Servises.RepositoryTransferService transfers) : ControllerBase
{
    [HttpGet]
    public Task<WalletResponse> Get([FromQuery] int page = 1, CancellationToken ct = default) => service.GetAsync(page, ct);
    [HttpPost("top-up")]
    public Task<WalletBalanceResponse> TopUp(WalletAmountRequest request, CancellationToken ct) => service.TopUpAsync(request, ct);
    [HttpGet("quote/{projectId:guid}")]
    public Task<WalletQuoteResponse> Quote(Guid projectId, CancellationToken ct) => service.QuoteAsync(projectId, ct);
    [HttpPost("checkout/{projectId:guid}")]
    public Task<WalletDealResponse> Checkout(Guid projectId, WalletCheckoutRequest request, CancellationToken ct) => service.CheckoutAsync(projectId, request, ct);
    [HttpGet("deals/{id:guid}")]
    public Task<WalletDealResponse> Deal(Guid id, CancellationToken ct) => service.GetDealAsync(id, ct);
    [HttpPost("deals/{id:guid}")]
    public Task<WalletDealResponse> ActOnDeal(Guid id, WalletActionRequest request, CancellationToken ct) => service.ActOnDealAsync(id, request, ct);
    [HttpGet("deals/{id:guid}/repository-transfer")]
    public Task<RepositoryTransferTarget> TransferTarget(Guid id, CancellationToken ct) => transfers.PreviewAsync(id, ct);
    [HttpPost("deals/{id:guid}/repository-transfer")]
    public async Task<WalletDealResponse> Transfer(Guid id, RepositoryTransferTarget target, CancellationToken ct)
    {
        await transfers.StartAsync(id, target, ct);
        return await service.GetDealAsync(id, ct);
    }
    [HttpPost("withdrawals")]
    public Task<WalletWithdrawalResponse> Withdraw(WalletAmountRequest request, CancellationToken ct) => service.WithdrawAsync(request, ct);
    [HttpPost("withdrawals/{id:guid}")]
    public Task<WalletWithdrawalResponse> ActOnWithdrawal(Guid id, WalletActionRequest request, CancellationToken ct) => service.ActOnWithdrawalAsync(id, request, ct);
    [HttpGet("admin")]
    public Task<WalletAdminResponse> Admin([FromQuery] int page = 1, CancellationToken ct = default) => service.AdminAsync(page, ct);
}
