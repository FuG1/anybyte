using Anybyte.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Anybyte.Data.Configurations;

public sealed class ConversationConfiguration : IEntityTypeConfiguration<Conversation>
{
    public void Configure(EntityTypeBuilder<Conversation> entity)
    {
        entity.HasOne<User>().WithMany().HasForeignKey(x => x.BuyerId).OnDelete(DeleteBehavior.Restrict);
        entity.HasOne<User>().WithMany().HasForeignKey(x => x.SellerId).OnDelete(DeleteBehavior.Restrict);

        entity.HasIndex(x => new { x.BuyerId, x.SellerId })
            .IsUnique()
            .HasDatabaseName("IX_Conversations_OpenSupport")
            .HasFilter(
                "\"ProjectId\" IS NULL AND " +
                "\"Support\" = TRUE AND " +
                "\"Status\" = 'open'");
    }
}
