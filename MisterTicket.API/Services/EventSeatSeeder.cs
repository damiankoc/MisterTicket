using Microsoft.EntityFrameworkCore;
using MisterTicket.API.Data;
using MisterTicket.API.Models;

namespace MisterTicket.API.Services;

public class EventSeatSeeder
{
    private readonly ApplicationDbContext _db;

    public EventSeatSeeder(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task EnsureEventSeatsCreatedAsync(int eventId, CancellationToken ct = default)
    {
        var alreadyCreated = await _db.EventSeats.AnyAsync(es => es.EventId == eventId, ct);
        if (alreadyCreated) return;

        var ev = await _db.Events
            .AsNoTracking()
            .FirstOrDefaultAsync(e => e.Id == eventId, ct);

        if (ev is null)
            throw new KeyNotFoundException("Event not found.");

        var seats = await _db.Seats
            .AsNoTracking()
            .Include(s => s.Zone)
            .Where(s => s.StadiumId == ev.StadiumId)
            .ToListAsync(ct);

        if (seats.Count == 0)
            throw new InvalidOperationException("No seats found for this stadium. Run StadiumSeeder first.");

        if (seats.Any(s => s.Zone == null))
            throw new InvalidOperationException("Seat.Zone is missing. Ensure seats are seeded with valid ZoneId.");

        var eventSeats = seats.Select(s => new EventSeat
        {
            EventId = ev.Id,
            SeatId = s.Id,

            Status = SeatStatus.Free,

            ZoneName = s.Zone!.Name,
            ZoneColorHex = s.Zone!.ColorHex,

            UnitPrice = Math.Round(ev.BasePrice * s.Zone!.PriceMultiplier, 2),

            TemporaryReservationId = null
        }).ToList();

        _db.EventSeats.AddRange(eventSeats);
        await _db.SaveChangesAsync(ct);
    }
}
