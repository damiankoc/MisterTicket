using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MisterTicket.API.Data;
using MisterTicket.API.DTOs;
using MisterTicket.API.Models;
using MisterTicket.API.Services;

namespace MisterTicket.API.Controllers;

[ApiController]
[Route("stadiums")]
[Authorize(Roles = $"{Roles.Admin},{Roles.Organisateur}")]
public class StadiumsController : ControllerBase
{
    private readonly IStadiumService _service;

    public StadiumsController(IStadiumService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<List<StadiumDto>>> GetAll()
        => Ok(await _service.GetAllAsync());

    [HttpGet("{id:int}")]
    public async Task<ActionResult<StadiumDto>> GetById(int id)
    {
        var stadium = await _service.GetByIdAsync(id);
        return stadium == null ? NotFound() : Ok(stadium);
    }

    [HttpPost]
    public async Task<IActionResult> Create(
        [FromBody] CreateStadiumDto dto,
        [FromServices] ApplicationDbContext db,
        [FromServices] StadiumSeeder seeder,
        CancellationToken ct)
    {
        var stadium = new Stadium { Name = dto.Name, City = dto.City };

        db.Stadiums.Add(stadium);
        await db.SaveChangesAsync(ct);

        await seeder.EnsureZonesAndSeatsAsync(stadium.Id, ct);

        return CreatedAtAction(nameof(GetById), new { id = stadium.Id },
            new StadiumDto(stadium.Id, stadium.Name, stadium.City));
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateStadiumDto dto)
    {
        var ok = await _service.UpdateAsync(id, dto);
        return ok ? NoContent() : NotFound();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var ok = await _service.DeleteAsync(id);
        return ok ? NoContent() : NotFound();
    }
}
