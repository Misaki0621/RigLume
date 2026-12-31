package net.oxog.phonebox.deskpanel

import android.Manifest
import android.app.Activity
import android.app.Application
import android.content.pm.PackageManager
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class RigScanActivityTest {
    @Test fun deniedCameraClosesOnlyTheScanner() {
        val app: Application = RuntimeEnvironment.getApplication()
        shadowOf(app).denyPermissions(Manifest.permission.CAMERA)
        val controller = Robolectric.buildActivity(RigScanActivity::class.java).setup()
        try {
            val scanner = controller.get()
            val request = shadowOf(scanner).lastRequestedPermission
            assertEquals(listOf(Manifest.permission.CAMERA), request.requestedPermissions.toList())
            assertFalse(scanner.isFinishing)
            scanner.onRequestPermissionsResult(request.requestCode, request.requestedPermissions,
                intArrayOf(PackageManager.PERMISSION_DENIED))
            assertTrue(scanner.isFinishing)
            assertEquals(Activity.RESULT_CANCELED, shadowOf(scanner).resultCode)
        } finally {
            controller.pause().stop().destroy()
        }
    }
}
