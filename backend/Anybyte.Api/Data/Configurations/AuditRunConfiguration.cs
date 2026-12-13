
using Anybyte.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Anybyte.Data.Configurations;

public sealed class AuditRunConfiguration : IEntityTypeConfiguration<AuditRun>
{
    public void Configure(EntityTypeBuilder<AuditRun> entity)
    {
        entity.HasOne<Project>().WithMany().HasForeignKey(x => x.ProjectId);

        entity.ToTable("Audits", table =>
        {
            table.HasCheckConstraint(
                "CK_Audits_Status",
                "\"Status\" IN ('queued', 'running', 'completed', 'failed')");

            table.HasCheckConstraint(
                "CK_Audits_Attempts",
                "\"Attempts\" >= 0");
        });
    }
}
