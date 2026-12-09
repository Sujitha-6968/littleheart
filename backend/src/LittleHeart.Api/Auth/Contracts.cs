using System.ComponentModel.DataAnnotations;

namespace LittleHeart.Api.Auth;

public sealed record RegisterRequest(
    [Required, EmailAddress, MaxLength(256)] string Email,
    [Required, MinLength(8), MaxLength(128)] string Password,
    [Required, MaxLength(100)] string DisplayName);

public sealed record LoginRequest(
    [Required, MaxLength(256)] string Email,
    [Required, MaxLength(128)] string Password);

public sealed record UserDto(Guid Id, string Email, string DisplayName);

public sealed record AuthResponse(string Token, DateTime ExpiresAt, UserDto User);
