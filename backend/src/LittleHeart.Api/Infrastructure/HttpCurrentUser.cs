using LittleHeart.Infrastructure;

namespace LittleHeart.Api.Infrastructure;

/// <summary>Reads the user id from the validated JWT ("sub" claim).</summary>
public sealed class HttpCurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    public Guid? UserId
    {
        get
        {
            var value = accessor.HttpContext?.User.FindFirst("sub")?.Value;
            return Guid.TryParse(value, out var id) ? id : null;
        }
    }
}
