namespace Anybyte.Models;

public sealed class WalletDeal
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ProjectId { get; set; }
    public Guid BuyerId { get; set; }
    public Guid SellerId { get; set; }
    public Guid? OfferId { get; set; }
    public string ProjectTitle { get; set; } = "";
    public long Amount { get; set; }
    public string Status { get; set; } = "reserved";
    public long? TransferRepositoryId { get; set; }
    public string? TransferRecipientId { get; set; }
    public DateTime? TransferRequestedAt { get; set; }
    public string TransferMode { get; set; } = "simulation";
    public string DeliveryNote { get; set; } = "";
    public string Resolution { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
