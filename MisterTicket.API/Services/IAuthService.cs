using MisterTicket.API.DTOs;

namespace MisterTicket.API.Services;

public interface IAuthService
{
    Task<AuthResponseDto> RegisterClientAsync(RegisterRequestDto dto);
    Task<AuthResponseDto> LoginAsync(LoginRequestDto dto);
}
