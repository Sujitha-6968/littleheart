using LittleHeart.Infrastructure.Security;

namespace LittleHeart.Tests;

public class PasswordHasherTests
{
    private readonly PasswordHasher _hasher = new();

    [Fact]
    public void Correct_password_verifies()
    {
        var hash = _hasher.Hash("correct horse battery staple");
        Assert.True(_hasher.Verify("correct horse battery staple", hash));
    }

    [Fact]
    public void Wrong_password_is_rejected()
    {
        var hash = _hasher.Hash("secret-123");
        Assert.False(_hasher.Verify("secret-124", hash));
    }

    [Fact]
    public void Same_password_gets_a_different_salt_each_time()
    {
        Assert.NotEqual(_hasher.Hash("same"), _hasher.Hash("same"));
    }

    [Theory]
    [InlineData("")]
    [InlineData("not-a-hash")]
    [InlineData("v1.600000.@@@.@@@")]
    public void Malformed_hashes_are_rejected_instead_of_throwing(string stored)
    {
        Assert.False(_hasher.Verify("anything", stored));
    }
}
