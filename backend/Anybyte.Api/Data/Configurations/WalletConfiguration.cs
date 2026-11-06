using Anybyte.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Anybyte.Data;

public sealed class WalletConfiguration : IEntityTypeConfiguration<WalletAccount>, IEntityTypeConfiguration<WalletEntry>,
    IEntityTypeConfiguration<WalletOperation>, IEntityTypeConfiguration<WalletDeal>, IEntityTypeConfiguration<WalletWithdrawal>
{
    public void Configure(EntityTypeBuilder<WalletAccount> b)
    {
        b.HasKey(x => x.UserId);
        b.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        b.ToTable("WalletAccounts", t => t.HasCheckConstraint("CK_WalletAccounts_Nonnegative", "\"Available\" >= 0 AND \"Reserved\" >= 0"));
    }
    public void Configure(EntityTypeBuilder<WalletEntry> b)
    {
        b.HasIndex(x => new { x.UserId, x.CreatedAt });
        b.Property(x => x.Kind).HasMaxLength(40);
        b.HasOne<WalletAccount>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
    }
    public void Configure(EntityTypeBuilder<WalletOperation> b)
    {
        b.HasKey(x => new { x.UserId, x.RequestId });
        b.Property(x => x.Fingerprint).HasMaxLength(160);
        b.HasOne<WalletAccount>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
    }
    public void Configure(EntityTypeBuilder<WalletDeal> b)
    {
        b.HasIndex(x => x.ProjectId).IsUnique().HasFilter("\"Status\" IN ('reserved', 'delivered', 'completed')");
        b.HasIndex(x => new { x.BuyerId, x.CreatedAt });
        b.HasIndex(x => new { x.SellerId, x.CreatedAt });
        b.Property(x => x.ProjectTitle).HasMaxLength(120);
        b.Property(x => x.Status).HasMaxLength(20);
        b.Property(x => x.DeliveryNote).HasMaxLength(2000);
        b.Property(x => x.Resolution).HasMaxLength(500);
        b.HasOne<Project>().WithMany().HasForeignKey(x => x.ProjectId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<User>().WithMany().HasForeignKey(x => x.BuyerId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<User>().WithMany().HasForeignKey(x => x.SellerId).OnDelete(DeleteBehavior.Restrict);
        b.ToTable("WalletDeals", t =>
        {
            t.HasCheckConstraint("CK_WalletDeals_Amount", "\"Amount\" > 0 AND \"BuyerId\" <> \"SellerId\"");
            t.HasCheckConstraint("CK_WalletDeals_Status", "\"Status\" IN ('reserved', 'delivered', 'completed', 'cancelled')");
        });
    }
    public void Configure(EntityTypeBuilder<WalletWithdrawal> b)
    {
        b.HasIndex(x => new { x.UserId, x.CreatedAt });
        b.Property(x => x.Status).HasMaxLength(20);
        b.Property(x => x.Resolution).HasMaxLength(500);
        b.HasOne<WalletAccount>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        b.ToTable("WalletWithdrawals", t =>
        {
            t.HasCheckConstraint("CK_WalletWithdrawals_Amount", "\"Amount\" > 0");
            t.HasCheckConstraint("CK_WalletWithdrawals_Status", "\"Status\" IN ('pending', 'completed', 'rejected', 'cancelled')");
        });
    }
}
