namespace MisterTicket.API.DTOs;

public record EventDto(int Id, string Title, DateTime StartDate, decimal BasePrice, int StadiumId, string StadiumName);

public record CreateEventDto(string Title, DateTime StartDate, decimal BasePrice, int StadiumId);
public record UpdateEventDto(string Title, DateTime StartDate, decimal BasePrice, int StadiumId);
