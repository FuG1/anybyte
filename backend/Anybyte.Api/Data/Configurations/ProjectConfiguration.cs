
using Anybyte.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Anybyte.Data.Configurations;

public sealed class ProjectConfiguration : IEntityTypeConfiguration<Project>
{
    public void Configure(EntityTypeBuilder<Project> entity)
    {
        entity.HasOne<User>().WithMany().HasForeignKey(x => x.SellerId).OnDelete(DeleteBehavior.Restrict);

        entity.ToTable("Projects", table =>
        {
            table.HasCheckConstraint(
                "CK_Projects_AuditScore",
                "\"AuditScore\" IS NULL OR \"AuditScore\" BETWEEN 0 AND 100");

            table.HasCheckConstraint(
                "CK_Projects_Price",
                "CAST(\"Price\" AS NUMERIC) >= 0");

            table.HasCheckConstraint(
                "CK_Projects_Review",
                "\"Review\" IN ('draft', 'pending', 'approved', 'rejected')");
        });
    }
}
