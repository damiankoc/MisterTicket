using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MisterTicket.API.DTOs;
using MisterTicket.API.Services;

namespace MisterTicket.API.Controllers;

[ApiController]
[Route("events")]
public class EventsController : ControllerBase
{
    private readonly IEventService _service;

    public EventsController(IEventService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<List<EventDto>>> GetAll()
        => Ok(await _service.GetAllAsync());

    [HttpGet("{id:int}")]
    public async Task<ActionResult<EventDto>> GetById(int id)
    {
        var ev = await _service.GetByIdAsync(id);
        return ev == null ? NotFound() : Ok(ev);
    }

    [HttpPost]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Organisateur}")]
    public async Task<ActionResult<EventDto>> Create([FromBody] CreateEventDto dto)
    {
        try
        {
            var created = await _service.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Organisateur}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateEventDto dto)
    {
        try
        {
            var ok = await _service.UpdateAsync(id, dto);
            return ok ? NoContent() : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Organisateur}")]
    public async Task<IActionResult> Delete(int id)
    {
        var ok = await _service.DeleteAsync(id);
        return ok ? NoContent() : NotFound();
    }

    [HttpGet("{eventId:int}/seats")]
    public async Task<IActionResult> GetEventSeats(int eventId)
    {
        var seats = await _service.GetEventSeatsAsync(eventId);
        return seats is null ? NotFound() : Ok(seats);
    }

    [HttpGet("{eventId:int}/stats")]
    [Authorize(Roles = "Admin,Organisateur")]
    public async Task<IActionResult> GetStats(int eventId, CancellationToken ct)
    {
        var stats = await _service.GetEventStatsAsync(eventId, ct);
        return stats is null ? NotFound() : Ok(stats);
    }

    [HttpGet("dashboard")]
    [Authorize(Roles = "Admin,Organisateur")]
    public async Task<IActionResult> GetDashboard(CancellationToken ct)
    {
        var dto = await _service.GetOrganizerDashboardAsync(ct);
        return Ok(dto);
    }
}
