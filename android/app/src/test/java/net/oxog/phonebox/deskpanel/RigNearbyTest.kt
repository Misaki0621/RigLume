package net.oxog.phonebox.deskpanel

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class RigNearbyTest {
    @Test fun restrictsBroadcastToOnePrivateSubnet() {
        fun target(ip: String, prefix: Int) =
            RigNearby.broadcast(java.net.InetAddress.getByName(ip) as java.net.Inet4Address, prefix)?.hostAddress
        assertEquals("10.22.3.255", target("10.22.2.20", 23))
        assertEquals("192.168.60.127", target("192.168.60.20", 25))
        assertNull(target("203.0.113.10", 24))
        assertNull(target("192.168.60.20", 8))
        assertNull(target("172.16.1.11", 31))
    }

    @Test fun onlyOneDistinctVerifiedComputerCanAutoConnect() {
        assertNull(RigNearby.automaticTarget(emptyList(), null))
        assertEquals("a", RigNearby.automaticTarget(listOf("a", "a"), null))
        assertEquals("b", RigNearby.automaticTarget(emptyList(), "b"))
        assertNull(RigNearby.automaticTarget(listOf("a"), "b"))
        assertNull(RigNearby.automaticTarget(listOf("a", "b"), null))
    }

    @Test fun acceptsOnlyMatchingFixedReplies() {
        val nonce = "a".repeat(32)
        val id = "0123456789ab"
        val good = "RIGLUME/1 HERE " + nonce.take(16) + " " + id
        assertEquals(id, RigNearby.parse(good, nonce))
        assertNull(RigNearby.parse(good, "b".repeat(32)))
        for (bad in listOf("", good + " ", good.dropLast(1), good.dropLast(1) + "z", good.replace("HERE", "FIND")))
            assertNull(RigNearby.parse(bad, nonce))
    }
}
