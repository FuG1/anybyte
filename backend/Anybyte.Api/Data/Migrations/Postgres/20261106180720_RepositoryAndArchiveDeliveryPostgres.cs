using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Anybyte.Api.Data.Migrations.Postgres
{
    /// <inheritdoc />
    public partial class RepositoryAndArchiveDeliveryPostgres : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "TransferRecipientId",
                table: "WalletDeals",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<long>(
                name: "TransferRepositoryId",
                table: "WalletDeals",
                type: "bigint",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "TransferRequestedAt",
                table: "WalletDeals",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "InstantArchiveDelivery",
                table: "Projects",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TransferRecipientId",
                table: "WalletDeals");

            migrationBuilder.DropColumn(
                name: "TransferRepositoryId",
                table: "WalletDeals");

            migrationBuilder.DropColumn(
                name: "TransferRequestedAt",
                table: "WalletDeals");

            migrationBuilder.DropColumn(
                name: "InstantArchiveDelivery",
                table: "Projects");
        }
    }
}
