using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using MisterTicket.API.Models;

namespace MisterTicket.API.Data;

public class ApplicationDbContext : IdentityDbContext<ApplicationUser>
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options) { }

    public DbSet<Stadium> Stadiums => Set<Stadium>();
    public DbSet<Zone> Zones => Set<Zone>();
    public DbSet<Seat> Seats => Set<Seat>();
    public DbSet<Event> Events => Set<Event>();
    public DbSet<Reservation> Reservations => Set<Reservation>();
    public DbSet<EventSeat> EventSeats => Set<EventSeat>();
    public DbSet<ReservationSeat> ReservationSeats => Set<ReservationSeat>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<Stadium>(e =>
        {
            e.Property(x => x.Name).HasMaxLength(200).IsRequired();
            e.Property(x => x.City).HasMaxLength(200).IsRequired();
        });

        builder.Entity<Zone>(e =>
        {
            e.Property(x => x.Name).HasMaxLength(100).IsRequired();
            e.Property(x => x.PriceMultiplier).HasColumnType("decimal(10,2)");

            e.Property(x => x.ColorHex).HasMaxLength(7).IsRequired();

            e.HasOne(x => x.Stadium)
             .WithMany(s => s.Zones)
             .HasForeignKey(x => x.StadiumId)
             .OnDelete(DeleteBehavior.Cascade);

            e.HasIndex(x => new { x.StadiumId, x.Name }).IsUnique();
        });

        builder.Entity<Seat>(e =>
        {
            e.Property(x => x.Row).HasMaxLength(10).IsRequired();

            e.HasOne(x => x.Stadium)
             .WithMany(s => s.Seats)
             .HasForeignKey(x => x.StadiumId)
             .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(x => x.Zone)
             .WithMany(z => z.Seats)
             .HasForeignKey(x => x.ZoneId)
             .OnDelete(DeleteBehavior.Restrict);

            e.HasIndex(x => new { x.StadiumId, x.Row, x.Number }).IsUnique();
        });

        builder.Entity<Event>(e =>
        {
            e.Property(x => x.Title).HasMaxLength(200).IsRequired();
            e.Property(x => x.BasePrice).HasColumnType("decimal(10,2)");

            e.HasOne(x => x.Stadium)
             .WithMany(s => s.Events)
             .HasForeignKey(x => x.StadiumId)
             .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Reservation>(e =>
        {
            e.Property(x => x.Status).HasConversion<int>();
            e.Property(x => x.TotalPrice).HasColumnType("decimal(10,2)");

            e.HasOne(r => r.User)
             .WithMany()
             .HasForeignKey(r => r.UserId)
             .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(r => r.Event)
             .WithMany(ev => ev.Reservations)
             .HasForeignKey(r => r.EventId)
             .OnDelete(DeleteBehavior.Restrict);

            e.HasMany(r => r.ReservationSeats)
             .WithOne(rs => rs.Reservation)
             .HasForeignKey(rs => rs.ReservationId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<EventSeat>(e =>
        {
            e.HasIndex(x => new { x.EventId, x.SeatId }).IsUnique();

            e.Property(x => x.Status).HasConversion<int>();
            e.Property(x => x.UnitPrice).HasColumnType("decimal(10,2)");

            e.Property(x => x.ZoneName).HasMaxLength(100).IsRequired();
            e.Property(x => x.ZoneColorHex).HasMaxLength(7).IsRequired();

            e.Property(x => x.RowVersion).IsRowVersion();

            e.HasOne(x => x.Event)
             .WithMany()
             .HasForeignKey(x => x.EventId)
             .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(x => x.Seat)
             .WithMany()
             .HasForeignKey(x => x.SeatId)
             .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(x => x.TemporaryReservation)
             .WithMany()
             .HasForeignKey(x => x.TemporaryReservationId)
             .OnDelete(DeleteBehavior.SetNull);
        });

        builder.Entity<ReservationSeat>(e =>
        {
            e.HasKey(x => new { x.ReservationId, x.EventSeatId });

            e.Property(x => x.UnitPrice).HasColumnType("decimal(10,2)");

            e.Property(x => x.ZoneName).HasMaxLength(100).IsRequired();

            e.HasOne(x => x.EventSeat)
             .WithMany()
             .HasForeignKey(x => x.EventSeatId)
             .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
