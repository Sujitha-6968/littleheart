using System.Text.Json.Serialization;

namespace LittleHeart.Domain;

/// <summary>
/// Base class for everything a user owns. <see cref="UserId"/> is never sent to or read from
/// clients (JsonIgnore): the server stamps it from the JWT, so a client cannot write into
/// someone else's data (no over-posting).
/// </summary>
public abstract class OwnedEntity
{
    public Guid Id { get; set; } // Unique identifier

    [JsonIgnore] // never sent to or accepted from the browser (preventing over-posting)
    public Guid UserId { get; set; } //user who owns the row
}
