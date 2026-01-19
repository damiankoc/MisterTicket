using MisterTicket.API.DTOs.Reservations;

namespace MisterTicket.API.Services;

public interface IReservationService
{
    Task<ReservationDto> CreateReservationAsync(int eventId, List<int> eventSeatIds, string userId, CancellationToken ct);
    Task CancelReservationAsync(int reservationId, string userId, CancellationToken ct);
    Task ConfirmPaymentAsync(int reservationId, string userId, CancellationToken ct);
    Task<List<ReservationDto>> GetMyReservationsAsync(string userId, CancellationToken ct);
}
