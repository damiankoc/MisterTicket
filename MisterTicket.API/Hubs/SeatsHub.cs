using Microsoft.AspNetCore.SignalR;

namespace MisterTicket.API.Hubs;

public class SeatsHub : Hub
{
    public static string EventGroup(int eventId) => $"event-{eventId}";

    public Task JoinEventGroup(int eventId)
        => Groups.AddToGroupAsync(Context.ConnectionId, EventGroup(eventId));

    public Task LeaveEventGroup(int eventId)
        => Groups.RemoveFromGroupAsync(Context.ConnectionId, EventGroup(eventId));
}
