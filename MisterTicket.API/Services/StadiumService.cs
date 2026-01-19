using Microsoft.EntityFrameworkCore;
using MisterTicket.API.Data;
using MisterTicket.API.DTOs;
using MisterTicket.API.Models;

namespace MisterTicket.API.Services;

public class StadiumService : IStadiumService
{
    private readonly ApplicationDbContext _db;

    public StadiumService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<List<StadiumDto>> GetAllAsync()
    {
        return await _db.Stadiums
            .AsNoTracking()
            .OrderBy(s => s.Name)
            .Select(s => new StadiumDto(s.Id, s.Name, s.City))
            .ToListAsync();
    }

    public async Task<StadiumDto?> GetByIdAsync(int id)
    {
        return await _db.Stadiums
            .AsNoTracking()
            .Where(s => s.Id == id)
            .Select(s => new StadiumDto(s.Id, s.Name, s.City))
            .FirstOrDefaultAsync();
    }

    public async Task<StadiumDto> CreateAsync(CreateStadiumDto dto)
    {
        var stadium = new Stadium { Name = dto.Name, City = dto.City };
        _db.Stadiums.Add(stadium);
        await _db.SaveChangesAsync();
        return new StadiumDto(stadium.Id, stadium.Name, stadium.City);
    }

    public async Task<bool> UpdateAsync(int id, UpdateStadiumDto dto)
    {
        var stadium = await _db.Stadiums.FirstOrDefaultAsync(s => s.Id == id);
        if (stadium == null) return false;

        stadium.Name = dto.Name;
        stadium.City = dto.City;

        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var stadium = await _db.Stadiums.FirstOrDefaultAsync(s => s.Id == id);
        if (stadium == null) return false;

        _db.Stadiums.Remove(stadium);
        await _db.SaveChangesAsync();
        return true;
    }
}
