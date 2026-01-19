using MisterTicket.API.Models;

namespace MisterTicket.API.DTOs.Seats;

public record SeatUpdateDto(
    int EventSeatId,
    SeatStatus Status
);
