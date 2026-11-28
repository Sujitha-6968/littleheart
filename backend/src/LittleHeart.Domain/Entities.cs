using System.ComponentModel.DataAnnotations;

namespace LittleHeart.Domain;

public class Appointment : OwnedEntity
{
    [Required, MaxLength(200)] public string Title { get; set; } = string.Empty;
    [MaxLength(200)] public string Provider { get; set; } = string.Empty;
    public AppointmentKind Kind { get; set; }
    public DateTime DateTime { get; set; }     // Floating local time (no time zone), same as the browser's datetime-local input.
    [MaxLength(300)] public string Location { get; set; } = string.Empty;
    [MaxLength(2000)] public string Notes { get; set; } = string.Empty;
    [Range(0, 10080)] public int RemindMinutesBefore { get; set; }
    public bool Done { get; set; }
}

public class FeedingEntry : OwnedEntity
{
    public PlanKind Kind { get; set; }
    public DateTime At { get; set; }
    [Range(0, 5000)] public decimal? AmountMl { get; set; }
    [Range(0, 600)] public int? DurationMin { get; set; }
    [MaxLength(1000)] public string Note { get; set; } = string.Empty;
}

public class Medication : OwnedEntity
{
    [Required, MaxLength(200)] public string Name { get; set; } = string.Empty;
    [MaxLength(100)] public string Dose { get; set; } = string.Empty;
    public List<string> Times { get; set; } = [];     // "HH:mm" strings. EF Core stores this primitive collection as a JSON column.
    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }    //Null = open ended.
    public bool Active { get; set; } 
    [MaxLength(1000)] public string Note { get; set; } = string.Empty;
}

public class DoseLog : OwnedEntity
{
    public Guid MedicationId { get; set; }
    public long Slot { get; set; }     //Scheduled time in epoch milliseconds (the frontend's slot key).
    public long TakenAt { get; set; }
    public DoseStatus Status { get; set; }
}

public class Question : OwnedEntity
{
    [Required, MaxLength(1000)] public string Text { get; set; } = string.Empty;
    public QuestionCategory Category { get; set; }
    public long CreatedAt { get; set; }
    public QuestionStatus Status { get; set; }
    [MaxLength(4000)] public string Answer { get; set; } = string.Empty;
}

public class Vital : OwnedEntity
{
    public DateTime At { get; set; }
    [Range(0, 50)] public decimal? WeightKg { get; set; }
    [Range(0, 200)] public decimal? HeightCm { get; set; }
    [Range(0, 100)] public int? Spo2 { get; set; }
    [Range(0, 300)] public int? HeartRate { get; set; }
    [Range(0, 300)] public int? Systolic { get; set; }
    [Range(0, 200)] public int? Diastolic { get; set; }
    [Range(25, 45)] public decimal? TemperatureC { get; set; }
    [MaxLength(1000)] public string Note { get; set; } = string.Empty;
}

public class Report : OwnedEntity
{
    [Required, MaxLength(200)] public string Title { get; set; } = string.Empty;
    public ReportKind Kind { get; set; }
    public DateOnly Date { get; set; }
    [MaxLength(4000)] public string Summary { get; set; } = string.Empty;
    [MaxLength(260)] public string FileName { get; set; } = string.Empty;
    public string DataUrl { get; set; } = string.Empty;     //Base64 data URL, up to ~1 MB. A bigger system would use Azure Blob Storage instead.
}

public class Episode : OwnedEntity
{
    public EpisodeType Type { get; set; }
    public DateTime StartedAt { get; set; }
    public Severity Severity { get; set; }
    [Range(0, 100)] public int? Spo2 { get; set; }
    [MaxLength(2000)] public string Note { get; set; } = string.Empty;
    public bool Resolved { get; set; }
}

public class Contact : OwnedEntity
{
    [Required, MaxLength(200)] public string Name { get; set; } = string.Empty;
    [MaxLength(100)] public string Role { get; set; } = string.Empty;
    [MaxLength(200)] public string Clinic { get; set; } = string.Empty;
    [MaxLength(50)] public string Phone { get; set; } = string.Empty;
    [MaxLength(256)] public string Email { get; set; } = string.Empty;
    public bool Primary { get; set; }
}

public class Milestone : OwnedEntity
{
    [Required, MaxLength(200)] public string Title { get; set; } = string.Empty;
    public DateOnly Date { get; set; }
    public MilestoneCategory Category { get; set; }
    [MaxLength(1000)] public string Note { get; set; } = string.Empty;
}

/// <summary>
/// Per-user singleton settings stored as JSON (baby profile, feeding plans, emergency card).
/// One row per (user, key). Deliberately schemaless: these are read and written as a whole.
/// </summary>
public class UserDocument
{
    public Guid UserId { get; set; }
    public string Key { get; set; } = string.Empty;
    public string Json { get; set; } = "{}";
    public DateTime UpdatedAt { get; set; }
}
