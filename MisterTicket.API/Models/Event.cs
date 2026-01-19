using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MisterTicket.API.Models;

public class Event
{
    public int Id { get; set; }

    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = default!;

    public DateTime StartDate { get; set; }

    public int StadiumId { get; set; }
    public Stadium Stadium { get; set; } = default!;

    [Column(TypeName = "decimal(10,2)")]
    public decimal BasePrice { get; set; } = 50m;

    public List<Reservation> Reservations { get; set; } = new();
}
