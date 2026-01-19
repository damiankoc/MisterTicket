using MisterTicket.API.DTOs;

namespace MisterTicket.API.Services;

public interface IStadiumService
{
    Task<List<StadiumDto>> GetAllAsync();
    Task<StadiumDto?> GetByIdAsync(int id);
    Task<StadiumDto> CreateAsync(CreateStadiumDto dto);
    Task<bool> UpdateAsync(int id, UpdateStadiumDto dto);
    Task<bool> DeleteAsync(int id);
}
