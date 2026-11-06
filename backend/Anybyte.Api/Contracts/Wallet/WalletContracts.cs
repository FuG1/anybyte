using System.ComponentModel.DataAnnotations;

namespace Anybyte.Contracts;

public sealed record RepositoryTransferTarget(long RepositoryId, string Repository, string RecipientId, string Recipient);
public sealed record WalletAmountRequest(Guid RequestId, decimal Amount);
public sealed record WalletCheckoutRequest(Guid RequestId, decimal ExpectedAmount, Guid? SellerOfferId = null);
public sealed record WalletActionRequest([Required, MaxLength(30)] string Action, [MaxLength(2000)] string? Note = null);
public sealed record WalletBalanceResponse(decimal Available, decimal Reserved);
public sealed record WalletEntryResponse(Guid Id, string Kind, decimal AvailableChange, decimal ReservedChange,
    decimal AvailableAfter, decimal ReservedAfter, Guid? ReferenceId, DateTime CreatedAt);
public sealed record WalletDealResponse(Guid Id, Guid ProjectId, Guid BuyerId, Guid SellerId, string ProjectTitle,
    decimal Amount, string Status, string TransferMode, string DeliveryNote, string Resolution, DateTime CreatedAt, DateTime UpdatedAt);
public sealed record WalletWithdrawalResponse(Guid Id, Guid UserId, decimal Amount, string Status, string Resolution,
    DateTime CreatedAt, DateTime? ResolvedAt);
public sealed record WalletResponse(WalletBalanceResponse Balance, IReadOnlyList<WalletEntryResponse> Entries,
    IReadOnlyList<WalletDealResponse> Deals, IReadOnlyList<WalletWithdrawalResponse> Withdrawals, bool HasMore);
public sealed record WalletAdminResponse(IReadOnlyList<WalletDealResponse> Deals, IReadOnlyList<WalletWithdrawalResponse> Withdrawals, bool HasMore);
public sealed record WalletQuoteResponse(Guid ProjectId, string ProjectTitle, string SellerName, decimal Amount, bool Negotiated, decimal Available, string TransferMode);
