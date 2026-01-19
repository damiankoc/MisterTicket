using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MisterTicket.API.Extensions;
using MisterTicket.API.Models;
using MisterTicket.API.Services;

namespace MisterTicket.API.Controllers;

[ApiController]
[Route("reservations")]
[Authorize(Roles = Roles.Client)]
public class ReservationsController : ControllerBase
{
    private readonly IReservationService _service;

    public ReservationsController(IReservationService service)
    {
        _service = service;
    }

    [HttpGet("mine")]
    public async Task<IActionResult> Mine(CancellationToken ct)
    {
        var list = await _service.GetMyReservationsAsync(User.GetUserIdOrThrow(), ct);
        return Ok(list);
    }

    [HttpPost("{id:int}/cancel")]
    public async Task<IActionResult> Cancel(int id, CancellationToken ct)
    {
        try
        {
            await _service.CancelReservationAsync(id, User.GetUserIdOrThrow(), ct);
            return NoContent();
        }
        catch (KeyNotFoundException) { return NotFound(); }
        catch (UnauthorizedAccessException) { return Forbid(); }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpPost("{id:int}/pay")]
    public async Task<IActionResult> Pay(int id, CancellationToken ct)
    {
        try
        {
            await _service.ConfirmPaymentAsync(id, User.GetUserIdOrThrow(), ct);
            return NoContent();
        }
        catch (KeyNotFoundException) { return NotFound(); }
        catch (UnauthorizedAccessException) { return Forbid(); }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpGet("{id:int}/ticket.pdf")]
    public async Task<IActionResult> GetTicket(int id, [FromServices] ITicketService tickets, CancellationToken ct)
    {
        try
        {
            var bytes = await tickets.GenerateTicketPdfAsync(id, User.GetUserIdOrThrow(), ct);
            return File(bytes, "application/pdf", $"ticket-{id}.pdf");
        }
        catch (KeyNotFoundException) { return NotFound(); }
        catch (UnauthorizedAccessException) { return Forbid(); }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }
}
