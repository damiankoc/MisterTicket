using MisterTicket.API.DTOs;
using MisterTicket.API.DTOs.Dashboard;

namespace MisterTicket.API.Services;

public interface IEventService
{
    Task<List<EventDto>> GetAllAsync();
    Task<EventDto?> GetByIdAsync(int id);

    Task<EventDto> CreateAsync(CreateEventDto dto);
    Task<bool> UpdateAsync(int id, UpdateEventDto dto);
    Task<bool> DeleteAsync(int id);

    Task<List<EventSeatDto>?> GetEventSeatsAsync(int eventId);
    Task<EventStatsDto?> GetEventStatsAsync(int eventId, CancellationToken ct = default);
    Task<OrganizerDashboardDto> GetOrganizerDashboardAsync(CancellationToken ct = default);
}
