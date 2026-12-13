
using Anybyte.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Anybyte.Data.Configurations;

public sealed class MessageConfiguration : IEntityTypeConfiguration<Message>
{
    public void Configure(EntityTypeBuilder<Message> entity)
    {
        entity.HasOne<Conversation>().WithMany().HasForeignKey(x => x.ConversationId);
        entity.HasOne<User>().WithMany().HasForeignKey(x => x.SenderId).OnDelete(DeleteBehavior.Restrict);

        entity.ToTable("Messages", table =>
        {
            table.HasCheckConstraint(
                "CK_Messages_Offer",
                "\"Offer\" IS NULL OR (CAST(\"Offer\" AS NUMERIC) > 0 AND CAST(\"Offer\" AS NUMERIC) <= 100000000)");
        });
    }
}
