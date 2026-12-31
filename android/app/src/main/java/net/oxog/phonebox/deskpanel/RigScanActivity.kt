package net.oxog.phonebox.deskpanel

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.WindowManager
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import com.google.zxing.BarcodeFormat
import com.journeyapps.barcodescanner.BarcodeView
import com.journeyapps.barcodescanner.CameraPreview
import com.journeyapps.barcodescanner.DefaultDecoderFactory
import com.journeyapps.barcodescanner.ViewfinderView
import java.util.Locale

/** Private QR reader. Frames stay in the native preview and the parent still asks before claiming a code. */
class RigScanActivity : Activity() {
    companion object {
        const val REQUEST = 4876
        const val RESULT = "riglume.pairing"
        private const val CAMERA_REQUEST = 1
    }

    private val strings by lazy {
        val tag = getSharedPreferences("panel-ui", MODE_PRIVATE).getString("language", null)
        if (tag == null) this else createConfigurationContext(Configuration(resources.configuration).apply {
            setLocale(Locale.forLanguageTag(tag))
        })
    }
    private lateinit var preview: BarcodeView
    private var scanResumed = false
    private var scanning = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE or WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        val pad = (16 * resources.displayMetrics.density).toInt()
        val page = LinearLayout(this).apply {
            fitsSystemWindows = true
            setBackgroundColor(Color.rgb(13, 18, 26))
        }
        preview = BarcodeView(this).apply {
            decoderFactory = DefaultDecoderFactory(listOf(BarcodeFormat.QR_CODE))
            cameraSettings.isContinuousFocusEnabled = true
            addStateListener(object : CameraPreview.StateListener {
                override fun previewSized() {}
                override fun previewStarted() {}
                override fun previewStopped() {}
                override fun cameraClosed() {}
                override fun cameraError(error: Exception) {
                    if (scanResumed) unavailable()
                }
            })
        }
        val finder = ViewfinderView(this, null).apply {
            setCameraPreview(preview)
            setLaserVisibility(false)
        }
        page.addView(FrameLayout(this).apply {
            addView(preview)
            addView(finder)
        }, LinearLayout.LayoutParams(0, -1, 1.65f))

        val hint = TextView(this).apply {
            text = strings.getString(R.string.rl_scan_guide)
            textSize = 15f
            setTextColor(Color.rgb(200, 213, 230))
            setPadding(0, pad, 0, pad)
        }
        val panel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(pad, pad, pad, pad)
            addView(TextView(this@RigScanActivity).apply {
                text = strings.getString(R.string.rl_scan)
                textSize = 21f
                setTextColor(Color.WHITE)
            })
            addView(hint)
            addView(Button(this@RigScanActivity).apply {
                text = strings.getString(R.string.rl_scan_back)
                isAllCaps = false
                setOnClickListener { finish() }
            })
        }
        page.addView(android.widget.ScrollView(this).apply {
            isFillViewport = true
            addView(panel)
        }, LinearLayout.LayoutParams(0, -1, 1f))
        setContentView(page)
        preview.decodeContinuous { result ->
            if (!scanResumed || isFinishing) return@decodeContinuous
            val raw = result.text
            if (PairingClipboard.scanned(raw) == null) {
                hint.text = strings.getString(R.string.rl_scan_invalid)
            } else {
                preview.stopDecoding()
                setResult(RESULT_OK, Intent().putExtra(RESULT, raw))
                finish()
            }
        }
        if (Build.VERSION.SDK_INT >= 23 && !allowed() && savedInstanceState == null) {
            requestPermissions(arrayOf(Manifest.permission.CAMERA), CAMERA_REQUEST)
        }
    }

    private fun allowed() = Build.VERSION.SDK_INT < 23 ||
        checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED

    private fun unavailable() {
        if (isFinishing) return
        Toast.makeText(this, strings.getString(R.string.rl_scan_unavailable), Toast.LENGTH_LONG).show()
        finish()
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == CAMERA_REQUEST) {
            if (!allowed()) unavailable() else startIfReady()
        }
    }

    private fun startIfReady() {
        if (scanResumed && !scanning && !isFinishing && allowed()) {
            scanning = true
            preview.resume()
        }
    }

    override fun onResume() {
        super.onResume()
        scanResumed = true
        startIfReady()
    }

    override fun onPause() {
        scanResumed = false
        if (scanning) preview.pause()
        scanning = false
        super.onPause()
    }
}
