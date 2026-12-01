using Microsoft.EntityFrameworkCore;

namespace LittleHeart.Infrastructure;

public static class DbInitializer
{
    /// <summary>
    /// If EF migrations exist (after "dotnet ef migrations add InitialCreate") they are applied.
    /// Before that, the schema is created straight from the model so the project runs on day one.
    /// </summary>
    public static async Task InitializeAsync(AppDbContext db, CancellationToken ct = default)
    {
        if (db.Database.IsRelational() && db.Database.GetMigrations().Any())
            await db.Database.MigrateAsync(ct);
        else
            await db.Database.EnsureCreatedAsync(ct);
    }
}
