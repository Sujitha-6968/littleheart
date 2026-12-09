namespace LittleHeart.Api.Auth;

public sealed class JwtOptions
{
    public string Issuer { get; set; } = "littleheart-api";
    public string Audience { get; set; } = "littleheart-web";
    public int ExpiryMinutes { get; set; } = 480;
    /// <summary>HMAC signing key, at least 32 characters. Comes from user-secrets / environment, never from git.</summary>
    public string Key { get; set; } = string.Empty;
}
