using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Anybyte.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class RepositoryAndArchiveDelivery : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "TransferRecipientId",
                table: "WalletDeals",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<long>(
                name: "TransferRepositoryId",
                table: "WalletDeals",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "TransferRequestedAt",
                table: "WalletDeals",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "InstantArchiveDelivery",
                table: "Projects",
                type: "INTEGER",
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
