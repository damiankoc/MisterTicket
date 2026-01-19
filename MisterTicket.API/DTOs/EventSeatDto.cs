using MisterTicket.API.Models;

namespace MisterTicket.API.DTOs;

public record EventSeatDto(
    int EventSeatId,
    string Row,
    int Number,
    string ZoneName,
    string ZoneColorHex,
    decimal UnitPrice,
    SeatStatus Status
);
