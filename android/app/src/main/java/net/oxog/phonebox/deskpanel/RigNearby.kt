package net.oxog.phonebox.deskpanel

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.os.Build
import android.os.SystemClock
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.Inet4Address
import java.net.InetSocketAddress
import java.net.SocketTimeoutException
import java.util.UUID

/** A hint only. A full pinned TLS handshake is required before saving any new address. */
internal object RigNearby {
    private const val PORT = 48766
    private val identifier = Regex("[a-f0-9]{12}")
    data class Hint(val shortId: String, val host: String, val network: Network)

    /** Select by Android transport, not vendor-specific interface names. LinkProperties works even
     * when NetworkInterface omits the broadcast address on newer Android versions. */
    @Suppress("DEPRECATION")
    fun discover(context: Context, visible: () -> Boolean): List<Hint> {
        if (Build.VERSION.SDK_INT < 22 || !visible()) return emptyList()
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        return runCatching {
            cm.allNetworks.flatMap { network ->
                val caps = cm.getNetworkCapabilities(network) ?: return@flatMap emptyList()
                if (!caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN) ||
                    caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) ||
                    !(caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ||
                        caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET))) return@flatMap emptyList()
                val props = cm.getLinkProperties(network) ?: return@flatMap emptyList()
                props.linkAddresses.mapNotNull { address ->
                    val ip = address.address as? Inet4Address ?: return@mapNotNull null
                    val target = broadcast(ip, address.prefixLength) ?: return@mapNotNull null
                    LanLink(ip, target, props.interfaceName.orEmpty(), address.prefixLength) to network
                }
            }.distinctBy { it.first.broadcast to it.second }.take(2)
                .flatMap { (link, network) -> find(link, network, visible) }.distinctBy { it.shortId to it.host }
        }.getOrDefault(emptyList())
    }

    internal fun broadcast(ip: Inet4Address, prefix: Int): Inet4Address? {
        if (!ip.isSiteLocalAddress || prefix !in 8..30) return null
        val bytes = ip.address
        for (i in bytes.indices) {
            val hostBits = (8 * (i + 1) - prefix).coerceIn(0, 8)
            bytes[i] = (bytes[i].toInt() or ((1 shl hostBits) - 1)).toByte()
        }
        return (java.net.InetAddress.getByAddress(bytes) as Inet4Address)
            .takeIf { it.isSiteLocalAddress && it != ip }
    }

    /** Only identities authenticated by a pinned certificate can take part in automatic selection. */
    fun automaticTarget(verified: List<String>, current: String?): String? =
        (verified + listOfNotNull(current)).distinct().singleOrNull()

    fun parse(text: String, nonce: String): String? {
        val prefix = "RIGLUME/1 HERE " + nonce.take(16) + " "
        if (!text.startsWith(prefix)) return null
        return text.drop(prefix.length).takeIf(identifier::matches)
    }

    /** One query on this Wi-Fi link, bounded listening. No address sweep, background loop or device name. */
    private fun find(link: LanLink, network: Network, visible: () -> Boolean): List<Hint> {
        val target = link.broadcast as? Inet4Address ?: return emptyList()
        if (Build.VERSION.SDK_INT < 22 || link.prefixLength !in 8..30 || !link.contains(target) || !visible()) return emptyList()
        val nonce = UUID.randomUUID().toString().replace("-", "")
        val question = "RIGLUME/1 FIND $nonce".toByteArray(Charsets.US_ASCII)
        val found = mutableListOf<Hint>()
        try {
            DatagramSocket(null).use { socket ->
                network.bindSocket(socket)
                socket.bind(InetSocketAddress(0))
                socket.broadcast = true
                socket.soTimeout = 200
                socket.send(DatagramPacket(question, question.size, target, PORT))
                val until = SystemClock.elapsedRealtime() + 1400
                val buffer = ByteArray(96)
                while (visible() && SystemClock.elapsedRealtime() < until && found.size < 24) {
                    val reply = DatagramPacket(buffer, buffer.size)
                    try { socket.receive(reply) } catch (_: SocketTimeoutException) { continue }
                    val peer = reply.address as? Inet4Address ?: continue
                    if (reply.port != PORT || !peer.isSiteLocalAddress || peer == link.address || !link.contains(peer)) continue
                    val shortId = parse(String(buffer, 0, reply.length, Charsets.US_ASCII), nonce) ?: continue
                    val hint = Hint(shortId, peer.hostAddress ?: continue, network)
                    if (hint !in found) found.add(hint)
                }
            }
        } catch (_: Exception) { /* Wi-Fi can disappear while the list is open. */ }
        return found
    }
}
