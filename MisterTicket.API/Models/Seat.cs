namespace MisterTicket.API.Models;

public class Seat
{
    public int Id { get; set; }

    public int StadiumId { get; set; }
    public Stadium Stadium { get; set; } = default!;

    public int ZoneId { get; set; }
    public Zone Zone { get; set; } = default!;

    public string Row { get; set; } = default!;

    public int Number { get; set; }
}
