using System.Text.Json;
using LittleHeart.Domain;
using LittleHeart.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LittleHeart.Api.Controllers;

/// <summary>Per-user singleton settings (baby profile, feeding plans, emergency card) stored as JSON.</summary>
[ApiController]
[Authorize]
[Route("api/documents")]
public class DocumentsController(AppDbContext db, ICurrentUser currentUser) : ControllerBase
{
    // A whitelist keeps the table from becoming a dumping ground for arbitrary keys.
    private static readonly HashSet<string> AllowedKeys = ["baby", "feeding-plans", "emergency"];
    private const int MaxJsonLength = 64 * 1024;

    [HttpGet("{key}")]
    public async Task<IActionResult> Get(string key, CancellationToken ct)
    {
        if (!AllowedKeys.Contains(key)) return NotFound();
        var doc = await db.UserDocuments.AsNoTracking().FirstOrDefaultAsync(d => d.Key == key, ct);
        return doc is null ? NotFound() : Content(doc.Json, "application/json");
    }

    [HttpPut("{key}")]
    public async Task<IActionResult> Put(string key, [FromBody] JsonElement body, CancellationToken ct)
    {
        if (!AllowedKeys.Contains(key)) return NotFound();

        var json = body.GetRawText();
        if (json.Length > MaxJsonLength)
            return Problem(detail: "Document is too large.", statusCode: StatusCodes.Status413PayloadTooLarge);

        var doc = await db.UserDocuments.FirstOrDefaultAsync(d => d.Key == key, ct);
        if (doc is null)
        {
            db.UserDocuments.Add(new UserDocument
            {
                UserId = currentUser.UserId ?? throw new InvalidOperationException("No authenticated user."),
                Key = key,
                Json = json,
                UpdatedAt = DateTime.UtcNow,
            });
        }
        else
        {
            doc.Json = json;
            doc.UpdatedAt = DateTime.UtcNow;
        }

        await db.SaveChangesAsync(ct);
        return NoContent();
    }
}
