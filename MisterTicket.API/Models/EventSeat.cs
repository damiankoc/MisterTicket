using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MisterTicket.API.Models;

public class EventSeat
{
    public int Id { get; set; }

    public int EventId { get; set; }
    public Event Event { get; set; } = default!;

    public int SeatId { get; set; }
    public Seat Seat { get; set; } = default!;

    public SeatStatus Status { get; set; } = SeatStatus.Free;

    public int? TemporaryReservationId { get; set; }
    public Reservation? TemporaryReservation { get; set; }

    [Column(TypeName = "decimal(10,2)")]
    public decimal UnitPrice { get; set; }

    [MaxLength(100)]
    public string ZoneName { get; set; } = string.Empty;

    [MaxLength(7)]
    public string ZoneColorHex { get; set; } = "#999999";

    [Timestamp]
    public byte[] RowVersion { get; set; } = Array.Empty<byte>();
}
