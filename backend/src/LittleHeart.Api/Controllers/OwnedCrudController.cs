using LittleHeart.Domain;
using LittleHeart.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LittleHeart.Api.Controllers;

/// <summary>
/// The CRUD that every user-owned resource shares. A concrete controller is one line:
/// a route and a type. Ownership comes from the DbContext query filter, so every method here
/// automatically only sees the signed-in user's rows.
/// </summary>
[ApiController]
[Authorize]
[Produces("application/json")]
public abstract class OwnedCrudController<T>(AppDbContext db) : ControllerBase where T : OwnedEntity
{
    protected AppDbContext Db => db;
    protected DbSet<T> Set => db.Set<T>();

    [HttpGet]
    public async Task<ActionResult<List<T>>> List(CancellationToken ct)
        => await Set.AsNoTracking().OrderBy(e => e.Id).ToListAsync(ct);

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<T>> Get(Guid id, CancellationToken ct)
    {
        var item = await Set.AsNoTracking().FirstOrDefaultAsync(e => e.Id == id, ct);
        return item is null ? NotFound() : item;
    }

    [HttpPost]
    public async Task<ActionResult<T>> Create([FromBody] T item, CancellationToken ct)
    {
        if (item.Id == Guid.Empty) item.Id = Guid.NewGuid();

        // IgnoreQueryFilters: an id that belongs to *another* user must also be rejected, not crash on the PK.
        if (await Set.IgnoreQueryFilters().AnyAsync(e => e.Id == item.Id, ct))
            return Problem(detail: "An item with this id already exists.", statusCode: StatusCodes.Status409Conflict);

        var error = await ValidateAsync(item, ct);
        if (error is not null)
            return Problem(detail: error, statusCode: StatusCodes.Status400BadRequest);

        Set.Add(item);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = item.Id }, item);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] T item, CancellationToken ct)
    {
        var existing = await Set.FirstOrDefaultAsync(e => e.Id == id, ct);
        if (existing is null) return NotFound();

        var error = await ValidateAsync(item, ct);
        if (error is not null)
            return Problem(detail: error, statusCode: StatusCodes.Status400BadRequest);

        item.Id = existing.Id;
        item.UserId = existing.UserId;
        db.Entry(existing).CurrentValues.SetValues(item);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var existing = await Set.FirstOrDefaultAsync(e => e.Id == id, ct);
        if (existing is not null)
        {
            Set.Remove(existing);
            await db.SaveChangesAsync(ct);
        }
        return NoContent(); // idempotent: deleting something already gone is fine
    }

    /// <summary>Hook for resource-specific rules. Return an error message, or null when valid.</summary>
    protected virtual Task<string?> ValidateAsync(T item, CancellationToken ct) => Task.FromResult<string?>(null);
}
