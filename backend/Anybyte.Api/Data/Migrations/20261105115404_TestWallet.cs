using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Anybyte.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class TestWallet : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "Reserved",
                table: "Projects",
                type: "INTEGER",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "TestCheckoutEnabled",
                table: "Projects",
                type: "INTEGER",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "WalletAccounts",
                columns: table => new
                {
                    UserId = table.Column<Guid>(type: "TEXT", nullable: false),
                    Available = table.Column<long>(type: "INTEGER", nullable: false),
                    Reserved = table.Column<long>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WalletAccounts", x => x.UserId);
                    table.CheckConstraint("CK_WalletAccounts_Nonnegative", "\"Available\" >= 0 AND \"Reserved\" >= 0");
                    table.ForeignKey(
                        name: "FK_WalletAccounts_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "WalletDeals",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    ProjectId = table.Column<Guid>(type: "TEXT", nullable: false),
                    BuyerId = table.Column<Guid>(type: "TEXT", nullable: false),
                    SellerId = table.Column<Guid>(type: "TEXT", nullable: false),
                    OfferId = table.Column<Guid>(type: "TEXT", nullable: true),
                    ProjectTitle = table.Column<string>(type: "TEXT", maxLength: 120, nullable: false),
                    Amount = table.Column<long>(type: "INTEGER", nullable: false),
                    Status = table.Column<string>(type: "TEXT", maxLength: 20, nullable: false),
                    DeliveryNote = table.Column<string>(type: "TEXT", maxLength: 2000, nullable: false),
                    Resolution = table.Column<string>(type: "TEXT", maxLength: 500, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WalletDeals", x => x.Id);
                    table.CheckConstraint("CK_WalletDeals_Amount", "\"Amount\" > 0 AND \"BuyerId\" <> \"SellerId\"");
                    table.CheckConstraint("CK_WalletDeals_Status", "\"Status\" IN ('reserved', 'delivered', 'completed', 'cancelled')");
                    table.ForeignKey(
                        name: "FK_WalletDeals_Projects_ProjectId",
                        column: x => x.ProjectId,
                        principalTable: "Projects",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_WalletDeals_Users_BuyerId",
                        column: x => x.BuyerId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_WalletDeals_Users_SellerId",
                        column: x => x.SellerId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "WalletEntries",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    UserId = table.Column<Guid>(type: "TEXT", nullable: false),
                    Kind = table.Column<string>(type: "TEXT", maxLength: 40, nullable: false),
                    AvailableChange = table.Column<long>(type: "INTEGER", nullable: false),
                    ReservedChange = table.Column<long>(type: "INTEGER", nullable: false),
                    AvailableAfter = table.Column<long>(type: "INTEGER", nullable: false),
                    ReservedAfter = table.Column<long>(type: "INTEGER", nullable: false),
                    ReferenceId = table.Column<Guid>(type: "TEXT", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WalletEntries", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WalletEntries_WalletAccounts_UserId",
                        column: x => x.UserId,
                        principalTable: "WalletAccounts",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "WalletOperations",
                columns: table => new
                {
                    UserId = table.Column<Guid>(type: "TEXT", nullable: false),
                    RequestId = table.Column<Guid>(type: "TEXT", nullable: false),
                    Fingerprint = table.Column<string>(type: "TEXT", maxLength: 160, nullable: false),
                    ResourceId = table.Column<Guid>(type: "TEXT", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WalletOperations", x => new { x.UserId, x.RequestId });
                    table.ForeignKey(
                        name: "FK_WalletOperations_WalletAccounts_UserId",
                        column: x => x.UserId,
                        principalTable: "WalletAccounts",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "WalletWithdrawals",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    UserId = table.Column<Guid>(type: "TEXT", nullable: false),
                    Amount = table.Column<long>(type: "INTEGER", nullable: false),
                    Status = table.Column<string>(type: "TEXT", maxLength: 20, nullable: false),
                    Resolution = table.Column<string>(type: "TEXT", maxLength: 500, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false),
                    ResolvedAt = table.Column<DateTime>(type: "TEXT", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WalletWithdrawals", x => x.Id);
                    table.CheckConstraint("CK_WalletWithdrawals_Amount", "\"Amount\" > 0");
                    table.CheckConstraint("CK_WalletWithdrawals_Status", "\"Status\" IN ('pending', 'completed', 'rejected', 'cancelled')");
                    table.ForeignKey(
                        name: "FK_WalletWithdrawals_WalletAccounts_UserId",
                        column: x => x.UserId,
                        principalTable: "WalletAccounts",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_WalletDeals_BuyerId_CreatedAt",
                table: "WalletDeals",
                columns: new[] { "BuyerId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_WalletDeals_ProjectId",
                table: "WalletDeals",
                column: "ProjectId",
                unique: true,
                filter: "\"Status\" IN ('reserved', 'delivered', 'completed')");

            migrationBuilder.CreateIndex(
                name: "IX_WalletDeals_SellerId_CreatedAt",
                table: "WalletDeals",
                columns: new[] { "SellerId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_WalletEntries_UserId_CreatedAt",
                table: "WalletEntries",
                columns: new[] { "UserId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_WalletWithdrawals_UserId_CreatedAt",
                table: "WalletWithdrawals",
                columns: new[] { "UserId", "CreatedAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WalletDeals");

            migrationBuilder.DropTable(
                name: "WalletEntries");

            migrationBuilder.DropTable(
                name: "WalletOperations");

            migrationBuilder.DropTable(
                name: "WalletWithdrawals");

            migrationBuilder.DropTable(
                name: "WalletAccounts");

            migrationBuilder.DropColumn(
                name: "Reserved",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "TestCheckoutEnabled",
                table: "Projects");
        }
    }
}
