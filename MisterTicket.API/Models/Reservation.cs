using System.ComponentModel.DataAnnotations.Schema;

namespace MisterTicket.API.Models;

public class Reservation
{
    public int Id { get; set; }

    public string UserId { get; set; } = string.Empty;
    public ApplicationUser User { get; set; } = default!;

    public int EventId { get; set; }
    public Event Event { get; set; } = default!;

    public ReservationStatus Status { get; set; } = ReservationStatus.Pending;

    public DateTime CreatedAt { get; set; }
    public DateTime ExpiresAt { get; set; }

    [Column(TypeName = "decimal(10,2)")]
    public decimal TotalPrice { get; set; }

    public List<ReservationSeat> ReservationSeats { get; set; } = new();
}
