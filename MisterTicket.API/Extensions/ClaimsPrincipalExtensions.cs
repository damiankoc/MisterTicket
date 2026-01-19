using System.Security.Claims;

namespace MisterTicket.API.Extensions;

public static class ClaimsPrincipalExtensions
{
    public static string GetUserIdOrThrow(this ClaimsPrincipal user)
    {
        var id = user.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(id))
            throw new InvalidOperationException("Missing NameIdentifier claim in JWT.");
        return id;
    }
}
