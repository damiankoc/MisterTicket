using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using MisterTicket.API.Data;
using MisterTicket.API.DTOs.Seats;
using MisterTicket.API.Hubs;
using MisterTicket.API.Models;

namespace MisterTicket.API.Services;

public class ReservationExpirationWorker : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IHubContext<SeatsHub> _hub;
    private readonly ILogger<ReservationExpirationWorker> _logger;
    private readonly IConfiguration _config;
    private int IntervalSeconds => _config.GetValue<int>("Reservation:WorkerIntervalSeconds", 30);

    public ReservationExpirationWorker(
        IServiceScopeFactory scopeFactory,
        IHubContext<SeatsHub> hub,
        ILogger<ReservationExpirationWorker> logger,
        IConfiguration config)
    {
        _scopeFactory = scopeFactory;
        _hub = hub;
        _logger = logger;
        _config = config;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await ExpirePendingReservations(stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "ReservationExpirationWorker error");
            }

            await Task.Delay(TimeSpan.FromSeconds(IntervalSeconds), stoppingToken);
        }
    }

    private async Task ExpirePendingReservations(CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

        var now = DateTime.UtcNow;

        var expired = await db.Reservations
            .Include(r => r.ReservationSeats)
            .Where(r => r.Status == ReservationStatus.Pending && r.ExpiresAt <= now)
            .ToListAsync(ct);

        if (expired.Count == 0) return;

        foreach (var r in expired)
        {
            await using var tx = await db.Database.BeginTransactionAsync(ct);

            r.Status = ReservationStatus.Expired;

            var eventSeatIds = r.ReservationSeats.Select(x => x.EventSeatId).ToList();

            await db.EventSeats
                .Where(es => es.TemporaryReservationId == r.Id && es.Status == SeatStatus.TemporarilyReserved)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(es => es.Status, SeatStatus.Free)
                    .SetProperty(es => es.TemporaryReservationId, (int?)null), ct);

            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);

            var updates = await db.EventSeats.AsNoTracking()
                .Where(es => es.EventId == r.EventId && eventSeatIds.Contains(es.Id))
                .Select(es => new SeatUpdateDto(es.Id, es.Status))
                .ToListAsync(ct);

            await _hub.Clients.Group(SeatsHub.EventGroup(r.EventId))
                .SendAsync("SeatsUpdated", r.EventId, updates, ct);

            await _hub.Clients.User(r.UserId)
                .SendAsync("ReservationUpdated", r.Id, r.Status.ToString(), ct);
        }
    }
}
