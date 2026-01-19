using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MisterTicket.API.Models;

public class ReservationSeat
{
    public int ReservationId { get; set; }
    public Reservation Reservation { get; set; } = default!;

    public int EventSeatId { get; set; }
    public EventSeat EventSeat { get; set; } = default!;

    [Column(TypeName = "decimal(10,2)")]
    public decimal UnitPrice { get; set; }

    [MaxLength(100)]
    public string ZoneName { get; set; } = string.Empty;
}
