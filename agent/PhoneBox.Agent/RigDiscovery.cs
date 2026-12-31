using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Text;

namespace PhoneBox.Agent;

/// <summary>Opt-in, link-local discovery. Replies only to one fixed-size datagram, never a heartbeat.
/// No names, pairing links, credentials or metrics. The short ID is only a hint for the phone's picker.</summary>
internal sealed class RigDiscovery(string fingerprint, Func<bool> enabled, ILogger<RigDiscovery> log) : BackgroundService
{
    internal const int Port = 48766;
    private const string Ask = "RIGLUME/1 FIND ";
    private const string Reply = "RIGLUME/1 HERE ";

    internal static string? Answer(ReadOnlySpan<byte> packet, string fingerprint)
    {
        if (packet.Length != Ask.Length + 32 || !packet.StartsWith("RIGLUME/1 FIND "u8)) return null;
        foreach (var b in packet[Ask.Length..])
            if (b is not (>= 48 and <= 57 or >= 97 and <= 102)) return null;
        return Reply + Encoding.ASCII.GetString(packet.Slice(Ask.Length, 16)) + " " + fingerprint[..12];
    }

    private static bool Private(byte[] ip) => ip.Length == 4 &&
        (ip[0] == 10 || ip[0] == 172 && ip[1] is >= 16 and <= 31 || ip[0] == 192 && ip[1] == 168);

    internal static bool SameLan(IPAddress from, IPAddress local, int prefix)
    {
        var a = from.GetAddressBytes();
        var b = local.GetAddressBytes();
        if (prefix is < 8 or > 30 || !Private(a) || !Private(b) || from.Equals(local)) return false;
        var mask = uint.MaxValue << (32 - prefix);
        var source = System.Buffers.Binary.BinaryPrimitives.ReadUInt32BigEndian(a);
        var own = System.Buffers.Binary.BinaryPrimitives.ReadUInt32BigEndian(b);
        return (source & mask) == (own & mask) && (source & ~mask) != 0 && (source & ~mask) != ~mask;
    }

    private static bool OnLink(IPAddress from, int index)
    {
        foreach (var nic in NetworkInterface.GetAllNetworkInterfaces())
        {
            if (nic.OperationalStatus != OperationalStatus.Up ||
                nic.NetworkInterfaceType is not (NetworkInterfaceType.Wireless80211 or NetworkInterfaceType.Ethernet)) continue;
            var props = nic.GetIPProperties();
            if (props.GetIPv4Properties()?.Index != index) continue;
            return props.UnicastAddresses.Any(a => a.Address.AddressFamily == AddressFamily.InterNetwork &&
                SameLan(from, a.Address, a.PrefixLength));
        }
        return false;
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        try
        {
            using var socket = new Socket(AddressFamily.InterNetwork, SocketType.Dgram, ProtocolType.Udp);
            socket.SetSocketOption(SocketOptionLevel.IP, SocketOptionName.PacketInformation, true);
            socket.Bind(new IPEndPoint(IPAddress.Any, Port));
            var buffer = new byte[128];
            EndPoint any = new IPEndPoint(IPAddress.Any, 0);
            long next = 0;
            while (!ct.IsCancellationRequested)
            {
                try
                {
                    var result = await socket.ReceiveMessageFromAsync(buffer.AsMemory(), SocketFlags.None, any, ct);
                    if (result.ReceivedBytes != Ask.Length + 32 || Environment.TickCount64 < next ||
                        result.RemoteEndPoint is not IPEndPoint { Port: >= 1024 } sender) continue;
                    var answer = Answer(buffer.AsSpan(0, result.ReceivedBytes), fingerprint);
                    if (answer is null) continue;
                    next = Environment.TickCount64 + 100;
                    if (!enabled() || !OnLink(sender.Address, result.PacketInformation.Interface)) continue;
                    await socket.SendToAsync(Encoding.ASCII.GetBytes(answer).AsMemory(), SocketFlags.None, sender, ct);
                }
                catch (SocketException e) when (e.SocketErrorCode is SocketError.MessageSize or SocketError.ConnectionReset) { }
            }
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested) { }
        catch (Exception e)
        {
            log.LogWarning("Nearby discovery unavailable ({Reason}). QR and USB still work.", e.GetType().Name);
        }
    }
}
