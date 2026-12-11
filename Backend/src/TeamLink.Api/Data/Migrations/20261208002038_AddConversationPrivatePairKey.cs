using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TeamLink.Api.Data.Migrations;

/// <inheritdoc />
public partial class _20261208002038_AddConversationPrivatePairKey : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "PrivatePairKey",
            table: "Conversations",
            type: "character varying(73)",
            maxLength: 73,
            nullable: true);

        migrationBuilder.CreateIndex(
            name: "IX_Conversations_PrivatePairKey",
            table: "Conversations",
            column: "PrivatePairKey",
            unique: true);

        migrationBuilder.AddCheckConstraint(
            name: "CK_Conversations_PrivatePairKey",
            table: "Conversations",
            sql: "(\"Type\" = 'PRIVATE' AND \"PrivatePairKey\" IS NOT NULL) OR (\"Type\" <> 'PRIVATE' AND \"PrivatePairKey\" IS NULL)");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropIndex(
            name: "IX_Conversations_PrivatePairKey",
            table: "Conversations");

        migrationBuilder.DropCheckConstraint(
            name: "CK_Conversations_PrivatePairKey",
            table: "Conversations");

        migrationBuilder.DropColumn(
            name: "PrivatePairKey",
            table: "Conversations");
    }
}
