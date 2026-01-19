namespace MisterTicket.API.DTOs.Dashboard;

public record EventStatsDto(
    int EventId,
    int TotalSeats,
    int FreeSeats,
    int TempSeats,
    int SoldSeats,
    decimal RevenuePaid,
    decimal RevenueReserved,
    decimal RevenueMax,
    decimal OccupancyPct
);

public record DashboardRowDto(
    int EventId,
    string Title,
    DateTime StartDate,
    string StadiumName,
    EventStatsDto Stats
);

public record OrganizerDashboardDto(
    int EventsCount,
    decimal TotalRevenuePaid,
    decimal TotalRevenuePotential,
    List<DashboardRowDto> Events
);
