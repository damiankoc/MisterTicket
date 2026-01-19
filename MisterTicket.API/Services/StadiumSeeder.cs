using Microsoft.EntityFrameworkCore;
using MisterTicket.API.Data;
using MisterTicket.API.Models;

namespace MisterTicket.API.Services;

public class StadiumSeeder
{
    private readonly ApplicationDbContext _db;

    public StadiumSeeder(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task EnsureZonesAndSeatsAsync(int stadiumId, CancellationToken ct = default)
    {

        var existingZones = await _db.Zones
            .Where(z => z.StadiumId == stadiumId)
            .ToListAsync(ct);

        var desiredZones = new List<(string Name, decimal Multiplier, string ColorHex, string RowPrefix)>
        {
            ("Trybuna Wschodnia",          1.00m, "#2D9CDB", "E"), // Est (bleu)
            ("Trybuna Zachodnia",          1.20m, "#27AE60", "W"), // Ouest (vert)
            ("Trybuna Północna (Żyleta)",  0.90m, "#EB5757", "N"), // Nord / Żyleta (rouge)
            ("Trybuna Południowa",         0.95m, "#F2994A", "S")  // Sud (orange)
        };

        foreach (var dz in desiredZones)
        {
            var zone = existingZones.FirstOrDefault(z => z.Name == dz.Name);

            if (zone == null)
            {
                zone = new Zone
                {
                    StadiumId = stadiumId,
                    Name = dz.Name,
                    PriceMultiplier = dz.Multiplier,
                    ColorHex = dz.ColorHex
                };

                _db.Zones.Add(zone);
                existingZones.Add(zone);
            }
            else
            {
                zone.PriceMultiplier = dz.Multiplier;
                zone.ColorHex = dz.ColorHex;
            }
        }

        await _db.SaveChangesAsync(ct);

        var dbZones = await _db.Zones
            .Where(z => z.StadiumId == stadiumId)
            .ToListAsync(ct);

        async Task EnsureSeatsForZoneAsync(string zoneName, string rowPrefix)
        {
            var zone = dbZones.First(z => z.Name == zoneName);

            var hasSeatsInZone = await _db.Seats.AnyAsync(s => s.ZoneId == zone.Id, ct);
            if (hasSeatsInZone) return;

            var seats = new List<Seat>();

            for (int r = 1; r <= 5; r++)
            {
                for (int n = 1; n <= 10; n++)
                {
                    seats.Add(new Seat
                    {
                        StadiumId = stadiumId,
                        ZoneId = zone.Id,
                        Row = $"{rowPrefix}{r}",
                        Number = n
                    });
                }
            }

            _db.Seats.AddRange(seats);
            await _db.SaveChangesAsync(ct);
        }

        foreach (var dz in desiredZones)
        {
            await EnsureSeatsForZoneAsync(dz.Name, dz.RowPrefix);
        }
    }
}
