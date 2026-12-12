using LittleHeart.Domain;
using LittleHeart.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace LittleHeart.Tests;

/// <summary>The most important property of the data layer: one user can never see or change another user's rows.</summary>
public class TenantIsolationTests
{
    private sealed class FakeUser(Guid? id) : ICurrentUser
    {
        public Guid? UserId => id;
    }

    private static DbContextOptions<AppDbContext> NewDatabase() =>
        new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options;

    private static Appointment Sample(string title) => new()
    {
        Id = Guid.NewGuid(),
        Title = title,
        DateTime = new DateTime(2026, 11, 23, 10, 30, 0),
    };

    [Fact]
    public async Task A_user_only_sees_their_own_rows()
    {
        var options = NewDatabase();
        var alice = Guid.NewGuid();
        var bob = Guid.NewGuid();

        await using (var asAlice = new AppDbContext(options, new FakeUser(alice)))
        {
            asAlice.Appointments.Add(Sample("Alice's echo"));
            await asAlice.SaveChangesAsync();
        }

        await using var readAsAlice = new AppDbContext(options, new FakeUser(alice));
        await using var readAsBob = new AppDbContext(options, new FakeUser(bob));

        Assert.Single(await readAsAlice.Appointments.ToListAsync());
        Assert.Empty(await readAsBob.Appointments.ToListAsync());
    }

    [Fact]
    public async Task New_rows_are_stamped_with_the_current_user()
    {
        var options = NewDatabase();
        var alice = Guid.NewGuid();

        await using var db = new AppDbContext(options, new FakeUser(alice));
        db.Appointments.Add(Sample("Stamped"));
        await db.SaveChangesAsync();

        var stored = await db.Appointments.IgnoreQueryFilters().SingleAsync();
        Assert.Equal(alice, stored.UserId);
    }

    [Fact]
    public async Task Ownership_cannot_be_changed_by_an_update()
    {
        var options = NewDatabase();
        var alice = Guid.NewGuid();

        await using var db = new AppDbContext(options, new FakeUser(alice));
        var appointment = Sample("Original");
        db.Appointments.Add(appointment);
        await db.SaveChangesAsync();

        appointment.UserId = Guid.NewGuid(); // attempt to hand the row to someone else
        appointment.Title = "Changed";
        await db.SaveChangesAsync();

        var stored = await db.Appointments.IgnoreQueryFilters().SingleAsync();
        Assert.Equal(alice, stored.UserId);
    }

    [Fact]
    public async Task Saving_without_a_user_is_refused()
    {
        await using var db = new AppDbContext(NewDatabase(), new FakeUser(null));
        db.Appointments.Add(Sample("Nobody"));
        await Assert.ThrowsAsync<InvalidOperationException>(() => db.SaveChangesAsync());
    }
}
