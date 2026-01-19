using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using MisterTicket.API.Data;
using MisterTicket.API.Models;
using MisterTicket.API.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

builder.Services.AddCors(o =>
{
    o.AddPolicy("Front", p =>
        p.WithOrigins("http://localhost:4200")
         .AllowAnyHeader()
         .AllowAnyMethod()
         .AllowCredentials()
    );
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "MisterTicket API", Version = "v1" });

    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Enter: Bearer {your JWT token}"
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

builder.Services.AddDbContext<ApplicationDbContext>(options =>
{
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection"));
});

builder.Services
    .AddIdentity<ApplicationUser, IdentityRole>(options =>
    {
        options.Password.RequireDigit = true;
        options.Password.RequireNonAlphanumeric = false;
        options.Password.RequireUppercase = false;
        options.Password.RequiredLength = 6;
    })
    .AddEntityFrameworkStores<ApplicationDbContext>()
    .AddDefaultTokenProviders();

builder.Services.ConfigureApplicationCookie(options =>
{
    options.Events.OnRedirectToLogin = ctx =>
    {
        ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    };
    options.Events.OnRedirectToAccessDenied = ctx =>
    {
        ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
        return Task.CompletedTask;
    };
});

builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection("Jwt"));
var jwtOptions = builder.Configuration.GetSection("Jwt").Get<JwtOptions>()!;

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateIssuerSigningKey = true,
        ValidateLifetime = true,

        ValidIssuer = jwtOptions.Issuer,
        ValidAudience = jwtOptions.Audience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.Secret)),
        ClockSkew = TimeSpan.FromSeconds(30)
    };

    options.Events = new Microsoft.AspNetCore.Authentication.JwtBearer.JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            var accessToken = context.Request.Query["access_token"];
            var path = context.HttpContext.Request.Path;

            if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs/seats"))
                context.Token = accessToken;

            return Task.CompletedTask;
        }
    };
});

builder.Services.AddAuthorization();

builder.Services.AddSignalR();

builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IStadiumService, StadiumService>();
builder.Services.AddScoped<IEventService, EventService>();
builder.Services.AddScoped<EventSeatSeeder>();

builder.Services.AddScoped<IReservationService, ReservationService>();
builder.Services.AddHostedService<ReservationExpirationWorker>();

builder.Services.AddScoped<ITicketService, TicketService>();

builder.Services.AddScoped<StadiumSeeder>();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("Front");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.MapHub<MisterTicket.API.Hubs.SeatsHub>("/hubs/seats");

await SeedAsync(app);

app.Run();

static async Task SeedAsync(WebApplication app)
{
    using var scope = app.Services.CreateScope();
    var services = scope.ServiceProvider;

    var db = services.GetRequiredService<ApplicationDbContext>();
    await db.Database.MigrateAsync();

    var roleManager = services.GetRequiredService<RoleManager<IdentityRole>>();
    var userManager = services.GetRequiredService<UserManager<ApplicationUser>>();

    foreach (var r in new[] { Roles.Admin, Roles.Organisateur, Roles.Client })
    {
        if (!await roleManager.RoleExistsAsync(r))
            await roleManager.CreateAsync(new IdentityRole(r));
    }

    await EnsureUserAsync(userManager, Roles.Admin, "admin@misterticket.local", "Admin123!");
    await EnsureUserAsync(userManager, Roles.Organisateur, "orga@misterticket.local", "Orga123!");
    await EnsureUserAsync(userManager, Roles.Client, "clientA@misterticket.local", "Client123!");
    await EnsureUserAsync(userManager, Roles.Client, "clientB@misterticket.local", "Client123!");

    if (!await db.Stadiums.AnyAsync())
    {
        var stadium = new Stadium
        {
            Name = "Stadion Wojska Polskiego (Legia Warszawa)",
            City = "Warszawa"
        };

        db.Stadiums.Add(stadium);
        await db.SaveChangesAsync();

        var stadiumSeeder = services.GetRequiredService<StadiumSeeder>();
        await stadiumSeeder.EnsureZonesAndSeatsAsync(stadium.Id);

        var ev = new Event
        {
            Title = "Legia Warszawa - Match de démonstration",
            StartDate = DateTime.UtcNow.AddDays(14),
            StadiumId = stadium.Id,
            BasePrice = 50m
        };

        db.Events.Add(ev);
        await db.SaveChangesAsync();

        var eventSeatSeeder = services.GetRequiredService<EventSeatSeeder>();
        await eventSeatSeeder.EnsureEventSeatsCreatedAsync(ev.Id);
    }

    var seeder = services.GetRequiredService<EventSeatSeeder>();
    var ids = await db.Events.AsNoTracking().Select(e => e.Id).ToListAsync();
    foreach (var id in ids)
    {
        await seeder.EnsureEventSeatsCreatedAsync(id);
    }
}

static async Task EnsureUserAsync(UserManager<ApplicationUser> userManager, string role, string email, string password)
{
    var user = await userManager.FindByEmailAsync(email);
    if (user == null)
    {
        user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            EmailConfirmed = true
        };

        var created = await userManager.CreateAsync(user, password);
        if (!created.Succeeded)
        {
            throw new Exception($"Seed user failed: {email} -> " +
                                string.Join(" | ", created.Errors.Select(e => e.Description)));
        }
    }

    if (!await userManager.IsInRoleAsync(user, role))
        await userManager.AddToRoleAsync(user, role);
}
