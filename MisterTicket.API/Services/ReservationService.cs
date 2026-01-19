using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using MisterTicket.API.Data;
using MisterTicket.API.DTOs.Reservations;
using MisterTicket.API.DTOs.Seats;
using MisterTicket.API.Hubs;
using MisterTicket.API.Models;

namespace MisterTicket.API.Services;

public class ReservationService : IReservationService
{
    private readonly ApplicationDbContext _db;
    private readonly IHubContext<SeatsHub> _hub;
    private readonly IConfiguration _config;

    private int ExpirationMinutes => _config.GetValue<int>("Reservation:ExpirationMinutes", 5);

    public ReservationService(ApplicationDbContext db, IHubContext<SeatsHub> hub, IConfiguration config)
    {
        _db = db;
        _hub = hub;
        _config = config;
    }

    public async Task<ReservationDto> CreateReservationAsync(int eventId, List<int> eventSeatIds, string userId, CancellationToken ct)
    {
        if (eventSeatIds is null || eventSeatIds.Count == 0)
            throw new ArgumentException("EventSeatIds is required.");

        eventSeatIds = eventSeatIds.Distinct().ToList();

        var eventExists = await _db.Events.AsNoTracking().AnyAsync(e => e.Id == eventId, ct);
        if (!eventExists) throw new KeyNotFoundException("Event not found.");

        var validCount = await _db.EventSeats.AsNoTracking()
            .CountAsync(es => es.EventId == eventId && eventSeatIds.Contains(es.Id), ct);

        if (validCount != eventSeatIds.Count)
            throw new ArgumentException("One or more EventSeatIds do not belong to this event.");

        var now = DateTime.UtcNow;
        var expiresAt = now.AddMinutes(ExpirationMinutes);

        await using var tx = await _db.Database.BeginTransactionAsync(ct);

        var reservation = new Reservation
        {
            UserId = userId,
            EventId = eventId,
            Status = ReservationStatus.Pending,
            CreatedAt = now,
            ExpiresAt = expiresAt,
            TotalPrice = 0m
        };

        _db.Reservations.Add(reservation);
        await _db.SaveChangesAsync(ct);

        var updated = await _db.EventSeats
            .Where(es => es.EventId == eventId
                         && eventSeatIds.Contains(es.Id)
                         && es.Status == SeatStatus.Free)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(es => es.Status, SeatStatus.TemporarilyReserved)
                .SetProperty(es => es.TemporaryReservationId, reservation.Id),
                ct);

        if (updated != eventSeatIds.Count)
        {
            await tx.RollbackAsync(ct);
            throw new SeatConflictException("One or more seats are already reserved or sold.");
        }

        var seats = await _db.EventSeats.AsNoTracking()
            .Where(es => eventSeatIds.Contains(es.Id))
            .Select(es => new { es.Id, es.UnitPrice, es.ZoneName })
            .ToListAsync(ct);

        reservation.TotalPrice = seats.Sum(s => s.UnitPrice);

        foreach (var s in seats)
        {
            reservation.ReservationSeats.Add(new ReservationSeat
            {
                ReservationId = reservation.Id,
                EventSeatId = s.Id,
                UnitPrice = s.UnitPrice,
                ZoneName = s.ZoneName
            });
        }

        await _db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        await BroadcastSeatsUpdated(eventId, eventSeatIds, ct);

        await _hub.Clients.User(userId).SendAsync("ReservationUpdated", reservation.Id, reservation.Status.ToString(), ct);

        return MapReservation(reservation);
    }

    public async Task CancelReservationAsync(int reservationId, string userId, CancellationToken ct)
    {
        var r = await _db.Reservations
            .Include(x => x.ReservationSeats)
            .FirstOrDefaultAsync(x => x.Id == reservationId, ct);

        if (r is null) throw new KeyNotFoundException("Reservation not found.");
        if (r.UserId != userId) throw new UnauthorizedAccessException("Not your reservation.");

        if (r.Status != ReservationStatus.Pending)
            throw new InvalidOperationException("Only pending reservations can be cancelled.");

        await using var tx = await _db.Database.BeginTransactionAsync(ct);

        r.Status = ReservationStatus.Cancelled;

        var seatIds = r.ReservationSeats.Select(rs => rs.EventSeatId).ToList();

        await _db.EventSeats
            .Where(es => es.TemporaryReservationId == reservationId && es.Status == SeatStatus.TemporarilyReserved)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(es => es.Status, SeatStatus.Free)
                .SetProperty(es => es.TemporaryReservationId, (int?)null),
                ct);

        await _db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        await BroadcastSeatsUpdated(r.EventId, seatIds, ct);
        await _hub.Clients.User(userId).SendAsync("ReservationUpdated", r.Id, r.Status.ToString(), ct);
    }

    public async Task ConfirmPaymentAsync(int reservationId, string userId, CancellationToken ct)
    {
        var r = await _db.Reservations
            .Include(x => x.ReservationSeats)
            .FirstOrDefaultAsync(x => x.Id == reservationId, ct);

        if (r is null) throw new KeyNotFoundException("Reservation not found.");
        if (r.UserId != userId) throw new UnauthorizedAccessException("Not your reservation.");

        if (r.Status != ReservationStatus.Pending)
            throw new InvalidOperationException("Only pending reservations can be paid.");

        if (r.ExpiresAt <= DateTime.UtcNow)
            throw new InvalidOperationException("Reservation expired.");

        await using var tx = await _db.Database.BeginTransactionAsync(ct);

        r.Status = ReservationStatus.Paid;

        var seatIds = r.ReservationSeats.Select(rs => rs.EventSeatId).ToList();

        var updated = await _db.EventSeats
            .Where(es => es.TemporaryReservationId == reservationId && es.Status == SeatStatus.TemporarilyReserved)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(es => es.Status, SeatStatus.Sold)
                .SetProperty(es => es.TemporaryReservationId, (int?)null),
                ct);

        if (updated != seatIds.Count)
        {
            await tx.RollbackAsync(ct);
            throw new InvalidOperationException("Payment cannot be confirmed (seat state mismatch).");
        }

        await _db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        await BroadcastSeatsUpdated(r.EventId, seatIds, ct);
        await _hub.Clients.User(userId).SendAsync("ReservationUpdated", r.Id, r.Status.ToString(), ct);
    }

    public async Task<List<ReservationDto>> GetMyReservationsAsync(string userId, CancellationToken ct)
    {
        var list = await _db.Reservations
            .AsNoTracking()
            .Include(r => r.ReservationSeats)
            .Where(r => r.UserId == userId)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync(ct);

        return list.Select(MapReservation).ToList();
    }

    private static ReservationDto MapReservation(Reservation r)
        => new(
            r.Id,
            r.EventId,
            r.Status,
            r.CreatedAt,
            r.ExpiresAt,
            r.TotalPrice,
            r.ReservationSeats.Select(s => new ReservationSeatDto(s.EventSeatId, s.UnitPrice, s.ZoneName)).ToList()
        );

    private async Task BroadcastSeatsUpdated(int eventId, List<int> eventSeatIds, CancellationToken ct)
    {
        var updates = await _db.EventSeats
            .AsNoTracking()
            .Where(es => es.EventId == eventId && eventSeatIds.Contains(es.Id))
            .Select(es => new SeatUpdateDto(es.Id, es.Status))
            .ToListAsync(ct);

        await _hub.Clients.Group(SeatsHub.EventGroup(eventId))
            .SendAsync("SeatsUpdated", eventId, updates, ct);
    }
}

public class SeatConflictException : Exception
{
    public SeatConflictException(string message) : base(message) { }
}
