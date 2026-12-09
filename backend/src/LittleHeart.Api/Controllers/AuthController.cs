using LittleHeart.Api.Auth;
using LittleHeart.Domain;
using LittleHeart.Infrastructure;
using LittleHeart.Infrastructure.Security;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace LittleHeart.Api.Controllers;

[ApiController]
[Route("api/auth")]
[EnableRateLimiting("auth")] // slows down password guessing
public class AuthController(AppDbContext db, IPasswordHasher hasher, ITokenService tokens) : ControllerBase
{
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request, CancellationToken ct)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(u => u.Email == email, ct))
            return Problem(detail: "An account with this email already exists.", statusCode: StatusCodes.Status409Conflict);

        var user = new AppUser
        {
            Id = Guid.NewGuid(),
            Email = email,
            DisplayName = request.DisplayName.Trim(),
            PasswordHash = hasher.Hash(request.Password),
            CreatedAt = DateTime.UtcNow,
        };
        db.Users.Add(user);
        await db.SaveChangesAsync(ct);
        return tokens.Create(user);
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request, CancellationToken ct)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);

        // Same message for "no such user" and "wrong password": do not reveal which emails exist.
        if (user is null || !hasher.Verify(request.Password, user.PasswordHash))
            return Problem(detail: "Wrong email or password.", statusCode: StatusCodes.Status401Unauthorized);

        return tokens.Create(user);
    }
}
