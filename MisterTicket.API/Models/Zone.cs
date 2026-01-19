namespace MisterTicket.API.Models;

public class Zone
{
    public int Id { get; set; }

    public int StadiumId { get; set; }
    public Stadium Stadium { get; set; } = default!;

    public string Name { get; set; } = default!;

    public decimal PriceMultiplier { get; set; } = 1.0m;

    public string ColorHex { get; set; } = "#999999";

    public List<Seat> Seats { get; set; } = new();
}
