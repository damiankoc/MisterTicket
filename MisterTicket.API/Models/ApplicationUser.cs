using Microsoft.AspNetCore.Identity;

namespace MisterTicket.API.Models;

public class ApplicationUser : IdentityUser
{
    public string? FullName { get; set; }
}
