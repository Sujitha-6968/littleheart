namespace LittleHeart.Infrastructure;

/// <summary>Who is making the current request. Implemented by the API from the JWT.</summary>
public interface ICurrentUser
{
    Guid? UserId { get; }
}
