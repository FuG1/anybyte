using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Anybyte.Api.Data.Migrations.Postgres
{
    /// <inheritdoc />
    public partial class MarketplaceReviewPostgres : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "TransferMode",
                table: "WalletDeals",
                type: "text",
                nullable: false,
                defaultValue: "simulation");

            migrationBuilder.AddColumn<string>(
                name: "Decision",
                table: "Reports",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DiscussionId",
                table: "Reports",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "MessageSnapshot",
                table: "Reports",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "AllowSourceTransfer",
                table: "Projects",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "DeletionReason",
                table: "Projects",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletionRequestedBy",
                table: "Projects",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "WasPublished",
                table: "Projects",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "ModerationHidden",
                table: "Messages",
                type: "boolean",
                nullable: false,
                defaultValue: false);
            migrationBuilder.Sql("""
                UPDATE "Projects" SET "WasPublished" = TRUE
                WHERE "Review" = 'approved' OR "Sold" OR "Reserved" OR EXISTS (
                    SELECT 1 FROM "AdminLogs" l WHERE l."Action" = 'approve'
                    AND lower(l."Target") = lower(CAST("Projects"."Id" AS text))
                );
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TransferMode",
                table: "WalletDeals");

            migrationBuilder.DropColumn(
                name: "Decision",
                table: "Reports");

            migrationBuilder.DropColumn(
                name: "DiscussionId",
                table: "Reports");

            migrationBuilder.DropColumn(
                name: "MessageSnapshot",
                table: "Reports");

            migrationBuilder.DropColumn(
                name: "AllowSourceTransfer",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "DeletionReason",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "DeletionRequestedBy",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "WasPublished",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "ModerationHidden",
                table: "Messages");
        }
    }
}
