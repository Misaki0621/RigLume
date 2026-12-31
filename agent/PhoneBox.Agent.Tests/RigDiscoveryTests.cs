using System.Net;
using System.Text;
using PhoneBox.Agent;
using Xunit;

namespace PhoneBox.Agent.Tests;

public class RigDiscoveryTests
{
    [Fact]
    public void OnlyShortPublicIdAndNonceAreReturned()
    {
        var nonce = Guid.NewGuid().ToString("N");
        var request = "RIGLUME/1 FIND " + nonce;
        var fp = new string('b', 64);
        var reply = RigDiscovery.Answer(Encoding.ASCII.GetBytes(request), fp);
        Assert.Equal("RIGLUME/1 HERE " + nonce[..16] + " " + fp[..12], reply);
        Assert.True(reply!.Length <= request.Length);
        foreach (var malformed in new[] { "", request + "x", request[..^1], request[..^1] + "z", reply, request.ToLowerInvariant() })
            Assert.Null(RigDiscovery.Answer(Encoding.ASCII.GetBytes(malformed), fp));
    }

    [Fact]
    public void DiscoveryDefaultsOnlyApplyToNewInstallations()
    {
        var fresh = ConfigLoad.Read(DefaultSettings.For("windows")).Config;
        Assert.True(fresh.Lan.Enabled && fresh.Lan.Discoverable);
        Assert.False(fresh.Updates.Auto);
        Assert.Equal("riglume", Assert.Single(fresh.Pages).Template);
        Assert.False(ConfigLoad.Read("{}").Config.Lan.Enabled);
        Assert.False(ConfigLoad.Read("""{"lan":{"enabled":true}}""").Config.Lan.Discoverable);
        Assert.Throws<ConfigUnreadableException>(() =>
            ConfigLoad.Read("""{"lan":{"discoverable":"invalid"}}"""));
    }

    [Theory]
    [InlineData("10.0.0.4", 24, true)]
    [InlineData("10.0.0.130", 25, false)]
    [InlineData("10.0.0.2", 24, false)]
    [InlineData("10.0.0.255", 24, false)]
    [InlineData("10.0.0.0", 24, false)]
    [InlineData("10.0.1.2", 24, false)]
    [InlineData("10.0.1.2", 23, true)]
    [InlineData("10.0.0.3", 0, false)]
    [InlineData("203.0.113.1", 24, false)]
    [InlineData("::1", 24, false)]
    public void OnlySameLan(string sender, int bits, bool ok) =>
        Assert.Equal(ok, RigDiscovery.SameLan(IPAddress.Parse(sender), IPAddress.Parse("10.0.0.2"), bits));
}
