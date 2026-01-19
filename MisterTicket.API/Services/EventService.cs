using Microsoft.EntityFrameworkCore;
using MisterTicket.API.Data;
using MisterTicket.API.DTOs;
using MisterTicket.API.DTOs.Dashboard;
using MisterTicket.API.Models;

namespace MisterTicket.API.Services;

public class EventService : IEventService
{
    private readonly ApplicationDbContext _db;
    private readonly EventSeatSeeder _eventSeatSeeder;

    public EventService(ApplicationDbContext db, EventSeatSeeder eventSeatSeeder)
    {
        _db = db;
        _eventSeatSeeder = eventSeatSeeder;
    }

    public async Task<List<EventDto>> GetAllAsync()
    {
        return await _db.Events
            .AsNoTracking()
            .Include(e => e.Stadium)
            .OrderBy(e => e.StartDate)
            .Select(e => new EventDto(
                e.Id,
                e.Title,
                e.StartDate,
                e.BasePrice,
                e.StadiumId,
                e.Stadium.Name
            ))
            .ToListAsync();
    }

    public async Task<EventDto?> GetByIdAsync(int id)
    {
        return await _db.Events
            .AsNoTracking()
            .Include(e => e.Stadium)
            .Where(e => e.Id == id)
            .Select(e => new EventDto(
                e.Id,
                e.Title,
                e.StartDate,
                e.BasePrice,
                e.StadiumId,
                e.Stadium.Name
            ))
            .FirstOrDefaultAsync();
    }

    public async Task<EventDto> CreateAsync(CreateEventDto dto)
    {
        var stadiumExists = await _db.Stadiums.AnyAsync(s => s.Id == dto.StadiumId);
        if (!stadiumExists)
            throw new InvalidOperationException("Stadium not found.");

        var ev = new Event
        {
            Title = dto.Title,
            StartDate = dto.StartDate,
            BasePrice = dto.BasePrice,
            StadiumId = dto.StadiumId
        };

        _db.Events.Add(ev);
        await _db.SaveChangesAsync();

        await _eventSeatSeeder.EnsureEventSeatsCreatedAsync(ev.Id);

        var stadiumName = await _db.Stadiums
            .Where(s => s.Id == dto.StadiumId)
            .Select(s => s.Name)
            .FirstAsync();

        return new EventDto(ev.Id, ev.Title, ev.StartDate, ev.BasePrice, ev.StadiumId, stadiumName);
    }

    public async Task<bool> UpdateAsync(int id, UpdateEventDto dto)
    {
        var ev = await _db.Events.FirstOrDefaultAsync(e => e.Id == id);
        if (ev == null) return false;

        var stadiumExists = await _db.Stadiums.AnyAsync(s => s.Id == dto.StadiumId);
        if (!stadiumExists)
            throw new InvalidOperationException("Stadium not found.");

        ev.Title = dto.Title;
        ev.StartDate = dto.StartDate;
        ev.BasePrice = dto.BasePrice;
        ev.StadiumId = dto.StadiumId;

        await _db.SaveChangesAsync();

        return true;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var ev = await _db.Events.FirstOrDefaultAsync(e => e.Id == id);
        if (ev == null) return false;

        _db.Events.Remove(ev);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<List<EventSeatDto>?> GetEventSeatsAsync(int eventId)
    {
        var exists = await _db.Events.AsNoTracking().AnyAsync(e => e.Id == eventId);
        if (!exists) return null;

        var seats = await _db.EventSeats
            .AsNoTracking()
            .Include(es => es.Seat)
            .Where(es => es.EventId == eventId)
            .OrderBy(es => es.ZoneName)
            .ThenBy(es => es.Seat.Row)
            .ThenBy(es => es.Seat.Number)
            .Select(es => new EventSeatDto(
                es.Id,
                es.Seat.Row,
                es.Seat.Number,
                es.ZoneName,
                es.ZoneColorHex,
                es.UnitPrice,
                es.Status
            ))
            .ToListAsync();

        return seats;
    }

    public async Task<EventStatsDto?> GetEventStatsAsync(int eventId, CancellationToken ct = default)
    {
        var q = _db.EventSeats.AsNoTracking().Where(es => es.EventId == eventId);

        var total = await q.CountAsync(ct);
        if (total == 0) return null;

        var free = await q.CountAsync(es => es.Status == SeatStatus.Free, ct);
        var temp = await q.CountAsync(es => es.Status == SeatStatus.TemporarilyReserved, ct);
        var sold = await q.CountAsync(es => es.Status == SeatStatus.Sold, ct);

        var revPaid = await q.Where(es => es.Status == SeatStatus.Sold)
            .SumAsync(es => (decimal?)es.UnitPrice, ct) ?? 0m;

        var revReserved = await q.Where(es => es.Status == SeatStatus.TemporarilyReserved)
            .SumAsync(es => (decimal?)es.UnitPrice, ct) ?? 0m;

        var revMax = await q.SumAsync(es => (decimal?)es.UnitPrice, ct) ?? 0m;

        var occ = total == 0 ? 0m : Math.Round(((sold + temp) * 100m) / total, 2);

        return new EventStatsDto(eventId, total, free, temp, sold, revPaid, revReserved, revMax, occ);
    }

    public async Task<OrganizerDashboardDto> GetOrganizerDashboardAsync(CancellationToken ct = default)
    {
        var events = await _db.Events.AsNoTracking()
            .Include(e => e.Stadium)
            .OrderBy(e => e.StartDate)
            .Select(e => new { e.Id, e.Title, e.StartDate, StadiumName = e.Stadium.Name })
            .ToListAsync(ct);

        var rows = new List<DashboardRowDto>();
        decimal paid = 0m, potential = 0m;

        foreach (var e in events)
        {
            var stats = await GetEventStatsAsync(e.Id, ct);
            if (stats is null) continue;

            paid += stats.RevenuePaid;
            potential += (stats.RevenuePaid + stats.RevenueReserved);

            rows.Add(new DashboardRowDto(e.Id, e.Title, e.StartDate, e.StadiumName, stats));
        }

        return new OrganizerDashboardDto(rows.Count, paid, potential, rows);
    }
}
