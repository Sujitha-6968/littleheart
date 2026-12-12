using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Hosting;

namespace LittleHeart.Tests;

/// <summary>Runs the real API in memory (EF Core InMemory provider, environment "Testing").</summary>
public class ApiFactory : WebApplicationFactory<Program>
{
    public ApiFactory() => Environment.SetEnvironmentVariable("ASPNETCORE_ENVIRONMENT", "Testing");

    protected override void ConfigureWebHost(Microsoft.AspNetCore.Hosting.IWebHostBuilder builder)
        => builder.UseEnvironment("Testing");
}

public class ApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private sealed record AuthJson(string Token);

    private async Task<HttpClient> SignedInClientAsync()
    {
        var client = factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/register", new
        {
            email = $"{Guid.NewGuid():N}@example.test",
            password = "Password123!",
            displayName = "Test Parent",
        });
        response.EnsureSuccessStatusCode();
        var auth = await response.Content.ReadFromJsonAsync<AuthJson>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth!.Token);
        return client;
    }

    private static object NewAppointment(Guid id) => new
    {
        id,
        title = "Cardiology check",
        provider = "Dr. Example",
        kind = "doctor",
        dateTime = "2026-11-23T10:30", // exactly what <input type="datetime-local"> sends
        location = "",
        notes = "",
        remindMinutesBefore = 60,
        done = false,
    };

    [Fact]
    public async Task Requests_without_a_token_are_rejected()
    {
        var response = await factory.CreateClient().GetAsync("/api/appointments");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Registering_the_same_email_twice_returns_409()
    {
        var client = factory.CreateClient();
        var body = new { email = $"{Guid.NewGuid():N}@example.test", password = "Password123!", displayName = "Twice" };

        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("/api/auth/register", body)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await client.PostAsJsonAsync("/api/auth/register", body)).StatusCode);
    }

    [Fact]
    public async Task Wrong_password_returns_401()
    {
        var client = factory.CreateClient();
        var email = $"{Guid.NewGuid():N}@example.test";
        await client.PostAsJsonAsync("/api/auth/register", new { email, password = "Password123!", displayName = "A" });

        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password = "nope-nope-nope" });
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Short_passwords_are_rejected_by_validation()
    {
        var response = await factory.CreateClient().PostAsJsonAsync("/api/auth/register",
            new { email = $"{Guid.NewGuid():N}@example.test", password = "short", displayName = "A" });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Appointment_round_trips_in_the_shape_the_angular_app_uses()
    {
        var client = await SignedInClientAsync();
        var id = Guid.NewGuid();

        var created = await client.PostAsJsonAsync("/api/appointments", NewAppointment(id));
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);

        var json = await client.GetStringAsync("/api/appointments");
        Assert.Contains(id.ToString(), json);
        Assert.Contains("\"dateTime\":\"2026-11-23T10:30\"", json);
        Assert.Contains("\"kind\":\"doctor\"", json);
        Assert.DoesNotContain("userId", json, StringComparison.OrdinalIgnoreCase); // ownership never leaks
    }

    [Fact]
    public async Task Users_cannot_see_each_others_data()
    {
        var alice = await SignedInClientAsync();
        var bob = await SignedInClientAsync();

        await alice.PostAsJsonAsync("/api/appointments", NewAppointment(Guid.NewGuid()));

        Assert.Contains("Cardiology", await alice.GetStringAsync("/api/appointments"));
        Assert.Equal("[]", await bob.GetStringAsync("/api/appointments"));
    }

    [Fact]
    public async Task Medication_accepts_an_empty_end_date_and_a_dose_needs_a_real_medication()
    {
        var client = await SignedInClientAsync();
        var medicationId = Guid.NewGuid();

        var medication = await client.PostAsJsonAsync("/api/medications", new
        {
            id = medicationId,
            name = "Vitamin D",
            dose = "1 drop",
            times = new[] { "09:00" },
            startDate = "2026-11-23",
            endDate = "", // the Angular form sends an empty string for "no end date"
            active = true,
            note = "",
        });
        Assert.Equal(HttpStatusCode.Created, medication.StatusCode);

        var good = await client.PostAsJsonAsync("/api/dose-logs",
            new { id = Guid.NewGuid(), medicationId, slot = 1_700_000_000_000L, takenAt = 1_700_000_100_000L, status = "given" });
        Assert.Equal(HttpStatusCode.Created, good.StatusCode);

        var bad = await client.PostAsJsonAsync("/api/dose-logs",
            new { id = Guid.NewGuid(), medicationId = Guid.NewGuid(), slot = 1L, takenAt = 1L, status = "given" });
        Assert.Equal(HttpStatusCode.BadRequest, bad.StatusCode);
    }

    [Fact]
    public async Task Update_and_delete_work_and_delete_is_idempotent()
    {
        var client = await SignedInClientAsync();
        var id = Guid.NewGuid();
        await client.PostAsJsonAsync("/api/appointments", NewAppointment(id));

        var update = await client.PutAsJsonAsync($"/api/appointments/{id}", new
        {
            id,
            title = "Renamed",
            provider = "",
            kind = "hebamme",
            dateTime = "2026-11-24T09:00",
            location = "",
            notes = "",
            remindMinutesBefore = 30,
            done = true,
        });
        Assert.Equal(HttpStatusCode.NoContent, update.StatusCode);
        Assert.Contains("Renamed", await client.GetStringAsync($"/api/appointments/{id}"));

        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/appointments/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/appointments/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/api/appointments/{id}")).StatusCode);
    }

    [Fact]
    public async Task Documents_store_per_user_settings_and_reject_unknown_keys()
    {
        var client = await SignedInClientAsync();

        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/api/documents/baby")).StatusCode);

        var put = await client.PutAsJsonAsync("/api/documents/baby", new { name = "Mia", birthDate = "2026-09-14", parentName = "Sam" });
        Assert.Equal(HttpStatusCode.NoContent, put.StatusCode);
        Assert.Contains("Mia", await client.GetStringAsync("/api/documents/baby"));

        Assert.Equal(HttpStatusCode.NotFound, (await client.PutAsJsonAsync("/api/documents/evil", new { x = 1 })).StatusCode);
    }

    [Fact]
    public async Task Deleting_all_data_empties_every_list_but_keeps_the_account()
    {
        var client = await SignedInClientAsync();
        await client.PostAsJsonAsync("/api/appointments", NewAppointment(Guid.NewGuid()));

        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync("/api/account/data")).StatusCode);

        Assert.Equal("[]", await client.GetStringAsync("/api/appointments"));
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/account/export")).StatusCode);
    }
}
