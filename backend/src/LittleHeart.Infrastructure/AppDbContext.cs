using LittleHeart.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LittleHeart.Infrastructure;

/// <summary>
/// Multi-tenancy in one place: every <see cref="OwnedEntity"/> has a global query filter on
/// UserId, so a forgotten Where() can never leak another user's data, and SaveChanges stamps
/// the owner on new rows.
/// </summary>
public class AppDbContext : DbContext
{
    private readonly ICurrentUser _currentUser;

    public AppDbContext(DbContextOptions<AppDbContext> options, ICurrentUser currentUser) : base(options)
        => _currentUser = currentUser;

    // Referenced from the query filters. EF evaluates it per DbContext instance (per request).
    private Guid CurrentUserId => _currentUser.UserId ?? Guid.Empty;

    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<Appointment> Appointments => Set<Appointment>();
    public DbSet<FeedingEntry> FeedingEntries => Set<FeedingEntry>();
    public DbSet<Medication> Medications => Set<Medication>();
    public DbSet<DoseLog> DoseLogs => Set<DoseLog>();
    public DbSet<Question> Questions => Set<Question>();
    public DbSet<Vital> Vitals => Set<Vital>();
    public DbSet<Report> Reports => Set<Report>();
    public DbSet<Episode> Episodes => Set<Episode>();
    public DbSet<Contact> Contacts => Set<Contact>();
    public DbSet<Milestone> Milestones => Set<Milestone>();
    public DbSet<UserDocument> UserDocuments => Set<UserDocument>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<AppUser>(e =>
        {
            e.ToTable("Users");
            e.HasKey(u => u.Id);
            e.Property(u => u.Id).ValueGeneratedNever();
            e.Property(u => u.Email).IsRequired().HasMaxLength(256);
            e.Property(u => u.DisplayName).IsRequired().HasMaxLength(100);
            e.Property(u => u.PasswordHash).IsRequired().HasMaxLength(256);
            e.HasIndex(u => u.Email).IsUnique();
        });

        Owned<Appointment>(b, "Appointments", e =>
        {
            e.Property(x => x.Kind).HasConversion<string>().HasMaxLength(20);
            e.HasIndex(x => new { x.UserId, x.DateTime });
        });

        Owned<FeedingEntry>(b, "FeedingEntries", e =>
        {
            e.Property(x => x.Kind).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.AmountMl).HasPrecision(7, 1);
            e.HasIndex(x => new { x.UserId, x.At });
        });

        Owned<Medication>(b, "Medications", e =>
        {
            e.Property(x => x.StartDate).HasColumnType("date");
            e.Property(x => x.EndDate).HasColumnType("date");
        });

        // SQL Server forbids two cascade paths to the same table (User -> DoseLog and
        // User -> Medication -> DoseLog), so the direct User FK is NoAction here.
        Owned<DoseLog>(b, "DoseLogs", e =>
        {
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.HasOne<Medication>().WithMany().HasForeignKey(x => x.MedicationId).OnDelete(DeleteBehavior.Cascade);
            // One log per medication per scheduled slot: marking a dose twice updates, never duplicates.
            e.HasIndex(x => new { x.UserId, x.MedicationId, x.Slot }).IsUnique();
        }, DeleteBehavior.NoAction);

        Owned<Question>(b, "Questions", e =>
        {
            e.Property(x => x.Category).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
        });

        Owned<Vital>(b, "Vitals", e =>
        {
            e.Property(x => x.WeightKg).HasPrecision(6, 3);
            e.Property(x => x.HeightCm).HasPrecision(5, 1);
            e.Property(x => x.TemperatureC).HasPrecision(4, 1);
            e.HasIndex(x => new { x.UserId, x.At });
        });

        Owned<Report>(b, "Reports", e =>
        {
            e.Property(x => x.Kind).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Date).HasColumnType("date");
            e.Property(x => x.DataUrl).HasColumnType("nvarchar(max)");
        });

        Owned<Episode>(b, "Episodes", e =>
        {
            e.Property(x => x.Type).HasConversion<string>().HasMaxLength(30);
            e.Property(x => x.Severity).HasConversion<string>().HasMaxLength(20);
            e.HasIndex(x => new { x.UserId, x.StartedAt });
        });

        Owned<Contact>(b, "Contacts", _ => { });

        Owned<Milestone>(b, "Milestones", e =>
        {
            e.Property(x => x.Category).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Date).HasColumnType("date");
        });

        b.Entity<UserDocument>(e =>
        {
            e.ToTable("UserDocuments");
            e.HasKey(d => new { d.UserId, d.Key });
            e.Property(d => d.Key).HasMaxLength(64);
            e.Property(d => d.Json).IsRequired().HasColumnType("nvarchar(max)");
            e.HasOne<AppUser>().WithMany().HasForeignKey(d => d.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasQueryFilter(d => d.UserId == CurrentUserId);
        });
    }

    private void Owned<T>(
        ModelBuilder b,
        string table,
        Action<EntityTypeBuilder<T>> configure,
        DeleteBehavior onUserDelete = DeleteBehavior.Cascade) where T : OwnedEntity
    {
        var e = b.Entity<T>();
        e.ToTable(table);
        e.HasKey(x => x.Id);
        e.Property(x => x.Id).ValueGeneratedNever(); // ids are generated by the client (GUIDs)
        e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(onUserDelete);
        e.HasQueryFilter(x => x.UserId == CurrentUserId);
        configure(e);
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        StampOwner();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        StampOwner();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    private void StampOwner()
    {
        foreach (var entry in ChangeTracker.Entries<OwnedEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                if (CurrentUserId == Guid.Empty)
                    throw new InvalidOperationException("Cannot save user data without an authenticated user.");
                entry.Entity.UserId = CurrentUserId;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Property(x => x.UserId).IsModified = false; // ownership can never change
            }
        }
    }
}
