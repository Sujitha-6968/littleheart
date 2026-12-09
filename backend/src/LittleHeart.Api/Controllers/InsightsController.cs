using LittleHeart.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LittleHeart.Api.Controllers;

public sealed record DailyVital(DateOnly Day, decimal? AvgWeightKg, int? AvgSpo2, int? MinSpo2, int Readings);

/// <summary>
/// Read-only reporting. Shows the "other" half of an API: projecting to DTOs, AsNoTracking and
/// letting SQL Server do the grouping instead of loading every row into memory.
/// </summary>
[ApiController]
[Authorize]
[Route("api/insights")]
public class InsightsController(AppDbContext db) : ControllerBase
{
    [HttpGet("vitals-daily")]
    public async Task<ActionResult<List<DailyVital>>> VitalsDaily([FromQuery] int days = 30, CancellationToken ct = default)
    {
        days = Math.Clamp(days, 1, 365);
        var from = DateTime.Today.AddDays(-days);

        var rows = await db.Vitals
            .AsNoTracking()
            .Where(v => v.At >= from)
            .GroupBy(v => v.At.Date)
            .Select(g => new
            {
                Day = g.Key,
                AvgWeight = g.Average(v => v.WeightKg),
                AvgSpo2 = g.Average(v => (double?)v.Spo2),
                MinSpo2 = g.Min(v => v.Spo2),
                Readings = g.Count(),
            })
            .OrderBy(r => r.Day)
            .ToListAsync(ct);

        return rows
            .Select(r => new DailyVital(
                DateOnly.FromDateTime(r.Day),
                r.AvgWeight is null ? null : Math.Round(r.AvgWeight.Value, 3),
                r.AvgSpo2 is null ? null : (int)Math.Round(r.AvgSpo2.Value),
                r.MinSpo2,
                r.Readings))
            .ToList();
    }
}
