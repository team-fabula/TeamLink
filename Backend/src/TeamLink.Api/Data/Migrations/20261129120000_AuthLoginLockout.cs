using Microsoft.EntityFrameworkCore.Migrations;
namespace TeamLink.Api.Data.Migrations;

public partial class _20261129120000_AuthLoginLockout : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int>(name: "FailedLoginAttempts", table: "Users", type: "integer", nullable: false, defaultValue: 0);
        migrationBuilder.AddColumn<DateTime>(name: "LockedUntil", table: "Users", type: "timestamp with time zone", nullable: true);
    }
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(name: "FailedLoginAttempts", table: "Users");
        migrationBuilder.DropColumn(name: "LockedUntil", table: "Users");
    }
}
