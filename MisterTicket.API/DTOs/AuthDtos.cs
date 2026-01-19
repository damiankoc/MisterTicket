namespace MisterTicket.API.DTOs;

public record RegisterRequestDto(string Email, string Password, string? FullName);
public record LoginRequestDto(string Email, string Password);

public record AuthResponseDto(
    string Token,
    DateTime ExpiresAtUtc,
    string Email,
    string Role
);
