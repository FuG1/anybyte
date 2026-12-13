using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Anybyte.Api.Data.Migrations.Postgres
{
    public partial class AddOpenSupportConversationIndexPostgres : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_Conversations_OpenSupport",
                table: "Conversations",
                columns: new[] { "BuyerId", "SellerId" },
                unique: true,
                filter: "\"ProjectId\" IS NULL AND \"Support\" = TRUE AND \"Status\" = 'open'");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Conversations_OpenSupport",
                table: "Conversations");
        }
    }
}
