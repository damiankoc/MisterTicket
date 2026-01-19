namespace MisterTicket.API.DTOs;

public record StadiumDto(int Id, string Name, string City);

public record CreateStadiumDto(string Name, string City);
public record UpdateStadiumDto(string Name, string City);

public record ZoneDto(int Id, string Name, decimal PriceMultiplier, string ColorHex);

public record SeatDto(int Id, string Row, int Number, ZoneDto Zone);
