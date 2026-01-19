using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MisterTicket.API.Migrations
{
    /// <inheritdoc />
    public partial class InitialClean : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Zones_StadiumId",
                table: "Zones");

            migrationBuilder.AddColumn<string>(
                name: "ColorHex",
                table: "Zones",
                type: "nvarchar(7)",
                maxLength: 7,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "ZoneColorHex",
                table: "EventSeats",
                type: "nvarchar(7)",
                maxLength: 7,
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateIndex(
                name: "IX_Zones_StadiumId_Name",
                table: "Zones",
                columns: new[] { "StadiumId", "Name" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Zones_StadiumId_Name",
                table: "Zones");

            migrationBuilder.DropColumn(
                name: "ColorHex",
                table: "Zones");

            migrationBuilder.DropColumn(
                name: "ZoneColorHex",
                table: "EventSeats");

            migrationBuilder.CreateIndex(
                name: "IX_Zones_StadiumId",
                table: "Zones",
                column: "StadiumId");
        }
    }
}
