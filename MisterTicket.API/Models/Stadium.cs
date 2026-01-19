namespace MisterTicket.API.Models;

public class Stadium
{
    public int Id { get; set; }

    public string Name { get; set; } = default!;

    public string City { get; set; } = default!;

    public List<Zone> Zones { get; set; } = new();

    public List<Seat> Seats { get; set; } = new();

    public List<Event> Events { get; set; } = new();
}
