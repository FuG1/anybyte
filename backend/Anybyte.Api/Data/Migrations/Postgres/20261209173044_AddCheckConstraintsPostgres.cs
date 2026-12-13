using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Anybyte.Api.Data.Migrations.Postgres
{
    /// <inheritdoc />
    public partial class AddCheckConstraintsPostgres : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddCheckConstraint(
                name: "CK_Projects_AuditScore",
                table: "Projects",
                sql: "\"AuditScore\" IS NULL OR \"AuditScore\" BETWEEN 0 AND 100");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Projects_Price",
                table: "Projects",
                sql: "CAST(\"Price\" AS NUMERIC) >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Projects_Review",
                table: "Projects",
                sql: "\"Review\" IN ('draft', 'pending', 'approved', 'rejected')");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Messages_Offer",
                table: "Messages",
                sql: "\"Offer\" IS NULL OR (CAST(\"Offer\" AS NUMERIC) > 0 AND CAST(\"Offer\" AS NUMERIC) <= 100000000)");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Audits_Attempts",
                table: "Audits",
                sql: "\"Attempts\" >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Audits_Status",
                table: "Audits",
                sql: "\"Status\" IN ('queued', 'running', 'completed', 'failed')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Projects_AuditScore",
                table: "Projects");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Projects_Price",
                table: "Projects");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Projects_Review",
                table: "Projects");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Messages_Offer",
                table: "Messages");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Audits_Attempts",
                table: "Audits");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Audits_Status",
                table: "Audits");
        }
    }
}
