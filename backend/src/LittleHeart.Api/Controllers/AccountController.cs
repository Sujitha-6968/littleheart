using System.Text.Json;
using LittleHeart.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LittleHeart.Api.Controllers;

/// <summary>GDPR basics: let people take their data with them (export) and erase it (delete).</summary>
[ApiController]
[Authorize]
[Route("api/account")]
public class AccountController(AppDbContext db, ICurrentUser currentUser) : ControllerBase
{
    [HttpGet("export")]
    public async Task<IActionResult> Export(CancellationToken ct)
    {
        var export = new Dictionary<string, object>
        {
            ["exportedAt"] = DateTime.UtcNow,
            ["appointments"] = await db.Appointments.AsNoTracking().ToListAsync(ct),
            ["feedingEntries"] = await db.FeedingEntries.AsNoTracking().ToListAsync(ct),
            ["medications"] = await db.Medications.AsNoTracking().ToListAsync(ct),
            ["doseLogs"] = await db.DoseLogs.AsNoTracking().ToListAsync(ct),
            ["questions"] = await db.Questions.AsNoTracking().ToListAsync(ct),
            ["vitals"] = await db.Vitals.AsNoTracking().ToListAsync(ct),
            ["reports"] = await db.Reports.AsNoTracking().ToListAsync(ct),
            ["episodes"] = await db.Episodes.AsNoTracking().ToListAsync(ct),
            ["careTeam"] = await db.Contacts.AsNoTracking().ToListAsync(ct),
            ["milestones"] = await db.Milestones.AsNoTracking().ToListAsync(ct),
            ["settings"] = (await db.UserDocuments.AsNoTracking().ToListAsync(ct))
                .ToDictionary(d => d.Key, d => JsonDocument.Parse(d.Json).RootElement.Clone()),
        };
        return Ok(export);
    }

    /// <summary>Deletes every record the user owns but keeps the account.</summary>
    [HttpDelete("data")]
    public async Task<IActionResult> DeleteData(CancellationToken ct)
    {
        await RemoveAllUserDataAsync(ct);
        return NoContent();
    }

    /// <summary>Deletes the data and the account itself.</summary>
    [HttpDelete]
    public async Task<IActionResult> DeleteAccount(CancellationToken ct)
    {
        await RemoveAllUserDataAsync(ct);
        var id = currentUser.UserId;
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == id, ct);
        if (user is not null)
        {
            db.Users.Remove(user);
            await db.SaveChangesAsync(ct);
        }
        return NoContent();
    }

    private async Task RemoveAllUserDataAsync(CancellationToken ct)
    {
        // DoseLogs first: they reference Medications. The query filters keep this to the caller's rows.
        db.RemoveRange(await db.DoseLogs.ToListAsync(ct));
        db.RemoveRange(await db.Medications.ToListAsync(ct));
        db.RemoveRange(await db.Appointments.ToListAsync(ct));
        db.RemoveRange(await db.FeedingEntries.ToListAsync(ct));
        db.RemoveRange(await db.Questions.ToListAsync(ct));
        db.RemoveRange(await db.Vitals.ToListAsync(ct));
        db.RemoveRange(await db.Reports.ToListAsync(ct));
        db.RemoveRange(await db.Episodes.ToListAsync(ct));
        db.RemoveRange(await db.Contacts.ToListAsync(ct));
        db.RemoveRange(await db.Milestones.ToListAsync(ct));
        db.RemoveRange(await db.UserDocuments.ToListAsync(ct));
        await db.SaveChangesAsync(ct);
    }
}
