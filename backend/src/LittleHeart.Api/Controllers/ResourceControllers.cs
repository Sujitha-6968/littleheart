using LittleHeart.Domain;
using LittleHeart.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;

namespace LittleHeart.Api.Controllers;

// Route names match the Angular store keys one-to-one ("care-team", "dose-logs", ...).

[Route("api/appointments")]
public class AppointmentsController(AppDbContext db) : OwnedCrudController<Appointment>(db);

[Route("api/feeding-entries")]
public class FeedingEntriesController(AppDbContext db) : OwnedCrudController<FeedingEntry>(db);

[Route("api/medications")]
public class MedicationsController(AppDbContext db) : OwnedCrudController<Medication>(db);

[Route("api/questions")]
public class QuestionsController(AppDbContext db) : OwnedCrudController<Question>(db);

[Route("api/vitals")]
public class VitalsController(AppDbContext db) : OwnedCrudController<Vital>(db);

[Route("api/reports")]
public class ReportsController(AppDbContext db) : OwnedCrudController<Report>(db);

[Route("api/episodes")]
public class EpisodesController(AppDbContext db) : OwnedCrudController<Episode>(db);

[Route("api/care-team")]
public class CareTeamController(AppDbContext db) : OwnedCrudController<Contact>(db);

[Route("api/milestones")]
public class MilestonesController(AppDbContext db) : OwnedCrudController<Milestone>(db);

[Route("api/dose-logs")]
public class DoseLogsController(AppDbContext db) : OwnedCrudController<DoseLog>(db)
{
    // A dose can only be logged against a medication the caller owns. The query filter on
    // Medications makes AnyAsync check ownership as well as existence.
    protected override async Task<string?> ValidateAsync(DoseLog item, CancellationToken ct)
        => await Db.Medications.AnyAsync(m => m.Id == item.MedicationId, ct) ? null : "Unknown medication.";
}
