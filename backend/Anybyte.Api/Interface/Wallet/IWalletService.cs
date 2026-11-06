using Anybyte.Contracts;

namespace Anybyte.Interface;

public interface IWalletService
{
    Task<WalletResponse> GetAsync(int page, CancellationToken ct);
    Task<WalletBalanceResponse> TopUpAsync(WalletAmountRequest request, CancellationToken ct);
    Task<WalletQuoteResponse> QuoteAsync(Guid projectId, CancellationToken ct);
    Task<WalletDealResponse> CheckoutAsync(Guid projectId, WalletCheckoutRequest request, CancellationToken ct);
    Task<WalletDealResponse> GetDealAsync(Guid id, CancellationToken ct);
    Task<WalletDealResponse> ActOnDealAsync(Guid id, WalletActionRequest request, CancellationToken ct);
    Task<WalletWithdrawalResponse> WithdrawAsync(WalletAmountRequest request, CancellationToken ct);
    Task<WalletWithdrawalResponse> ActOnWithdrawalAsync(Guid id, WalletActionRequest request, CancellationToken ct);
    Task<WalletAdminResponse> AdminAsync(int page, CancellationToken ct);
}
