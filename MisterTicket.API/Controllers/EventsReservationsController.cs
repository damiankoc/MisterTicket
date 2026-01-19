using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MisterTicket.API.DTOs.Reservations;
using MisterTicket.API.Extensions;
using MisterTicket.API.Models;
using MisterTicket.API.Services;

namespace MisterTicket.API.Controllers;

[ApiController]
[Route("events/{eventId:int}/reservations")]
[Authorize(Roles = Roles.Client)]
public class EventsReservationsController : ControllerBase
{
    private readonly IReservationService _service;

    public EventsReservationsController(IReservationService service)
    {
        _service = service;
    }

    [HttpPost]
    public async Task<IActionResult> Create(int eventId, [FromBody] CreateReservationRequest req, CancellationToken ct)
    {
        if (req?.EventSeatIds == null || req.EventSeatIds.Count == 0)
            return BadRequest(new { message = "EventSeatIds is required." });

        try
        {
            var created = await _service.CreateReservationAsync(eventId, req.EventSeatIds, User.GetUserIdOrThrow(), ct);
            return Created($"/reservations/{created.Id}", created);
        }
        catch (KeyNotFoundException) { return NotFound(); }
        catch (ArgumentException ex) { return BadRequest(new { message = ex.Message }); }
        catch (SeatConflictException ex) { return Conflict(new { message = ex.Message }); }
    }
}
