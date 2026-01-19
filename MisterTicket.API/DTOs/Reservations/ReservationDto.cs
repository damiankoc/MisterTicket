using MisterTicket.API.Models;

namespace MisterTicket.API.DTOs.Reservations;

public record ReservationSeatDto(
    int EventSeatId,
    decimal UnitPrice,
    string ZoneName
);

public record ReservationDto(
    int Id,
    int EventId,
    ReservationStatus Status,
    DateTime CreatedAt,
    DateTime ExpiresAt,
    decimal TotalPrice,
    List<ReservationSeatDto> Seats
);
