using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Anybyte.Api.Data.Migrations.Postgres
{
    /// <inheritdoc />
    public partial class ChatOffersPostgres : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "OfferClosed",
                table: "Messages",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true);
            migrationBuilder.Sql("""
                WITH ranked AS (
                    SELECT "Id", ROW_NUMBER() OVER (PARTITION BY "ConversationId" ORDER BY "CreatedAt" DESC, "Id" DESC) AS n
                    FROM "Messages" WHERE "Offer" IS NOT NULL
                )
                UPDATE "Messages" SET "OfferClosed" = 'superseded' WHERE "Id" IN (SELECT "Id" FROM ranked WHERE n > 1)
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "OfferClosed",
                table: "Messages");
        }
    }
}
