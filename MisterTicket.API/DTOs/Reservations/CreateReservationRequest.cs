namespace MisterTicket.API.DTOs.Reservations;

public record CreateReservationRequest(List<int> EventSeatIds);
