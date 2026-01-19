using Microsoft.EntityFrameworkCore;
using MisterTicket.API.Data;
using MisterTicket.API.Models;
using QRCoder;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace MisterTicket.API.Services;

public interface ITicketService
{
    Task<byte[]> GenerateTicketPdfAsync(int reservationId, string userId, CancellationToken ct);
}

public class TicketService : ITicketService
{
    private readonly ApplicationDbContext _db;

    public TicketService(ApplicationDbContext db)
    {
        _db = db;
        QuestPDF.Settings.License = LicenseType.Community;
    }

    public async Task<byte[]> GenerateTicketPdfAsync(int reservationId, string userId, CancellationToken ct)
    {
        var r = await _db.Reservations
            .AsNoTracking()
            .Include(x => x.Event).ThenInclude(e => e.Stadium)
            .Include(x => x.ReservationSeats)
            .FirstOrDefaultAsync(x => x.Id == reservationId, ct);

        if (r is null) throw new KeyNotFoundException("Reservation not found.");
        if (r.UserId != userId) throw new UnauthorizedAccessException("Not your reservation.");
        if (r.Status != ReservationStatus.Paid)
            throw new InvalidOperationException("Ticket available only for paid reservations.");

        var qrBytes = GenerateQrPngBytes($"reservation:{r.Id};event:{r.EventId};total:{r.TotalPrice}");

        var pdf = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(30);

                page.Content().Column(col =>
                {
                    col.Spacing(10);

                    col.Item().Text("MisterTicket — Ticket").FontSize(20).SemiBold();

                    col.Item().Text($"Reservation ID: {r.Id}");
                    col.Item().Text($"Event: {r.Event.Title}");
                    col.Item().Text($"Date: {r.Event.StartDate:yyyy-MM-dd HH:mm}");
                    col.Item().Text($"Stadium: {r.Event.Stadium.Name} ({r.Event.Stadium.City})");

                    col.Item().LineHorizontal(1);

                    col.Item().Text("Seats").FontSize(14).SemiBold();
                    foreach (var s in r.ReservationSeats.OrderBy(x => x.ZoneName).ThenBy(x => x.EventSeatId))
                    {
                        col.Item().Text($"- Zone: {s.ZoneName} | EventSeatId: {s.EventSeatId} | Price: {s.UnitPrice} €");
                    }

                    col.Item().LineHorizontal(1);

                    col.Item().Text($"TOTAL: {r.TotalPrice} €").FontSize(14).SemiBold();

                    col.Item().Text("QR Code").FontSize(14).SemiBold();

                    col.Item().Row(row =>
                    {
                        row.Spacing(20);

                        row.ConstantItem(140)
                            .Height(140)
                            .Image(qrBytes)
                            .FitArea();

                        row.RelativeItem().Column(c =>
                        {
                            c.Item().Text("Scan to validate ticket (demo).")
                                .FontSize(11).FontColor(Colors.Grey.Darken2);
                            c.Item().Text($"reservationId: {r.Id}")
                                .FontSize(10).FontColor(Colors.Grey.Darken2);
                        });
                    });

                });
            });
        }).GeneratePdf();

        return pdf;
    }

    private static byte[] GenerateQrPngBytes(string payload)
    {
        using var generator = new QRCodeGenerator();
        using var data = generator.CreateQrCode(payload, QRCodeGenerator.ECCLevel.Q);
        var qr = new PngByteQRCode(data);
        return qr.GetGraphic(10);
    }
}
