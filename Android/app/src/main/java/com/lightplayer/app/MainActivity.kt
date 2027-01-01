package com.lightplayer.app
import android.app.*
import android.content.Intent
import android.content.pm.ActivityInfo
import android.graphics.Bitmap
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.*
import android.provider.Settings
import android.util.Base64
import android.view.*
import android.webkit.*
import org.json.*
import java.io.File
import kotlin.concurrent.thread

class MainActivity : Activity() {
    companion object { var command: ((String) -> Unit)? = null }
    private lateinit var web: WebView
    private lateinit var lib: Library
    private var granted = false
    private var full = false

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        val roots = getExternalFilesDirs(null).filterNotNull().map { File(it.path.substringBefore("/Android/")) }
        lib = Library(File(Environment.getExternalStorageDirectory(), "LightPlayer"), roots)
        web = object : WebView(this) {
            // giữ trang "đang hiện" để tiếng không dừng khi chạy nền
            override fun onWindowVisibilityChanged(v: Int) = super.onWindowVisibilityChanged(View.VISIBLE)
        }
        web.settings.apply {
            javaScriptEnabled = true; domStorageEnabled = true; allowFileAccess = true
            allowUniversalAccessFromFileURLs = true // chỉ nạp trang trong APK, CSP chặn mạng
            mediaPlaybackRequiresUserGesture = false
        }
        web.addJavascriptInterface(Bridge(), "N")
        web.webChromeClient = WebChromeClient()
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = true
        }
        setContentView(web)
        command = { c -> js("lpCommand(${JSONObject.quote(c)})") }
        granted = Environment.isExternalStorageManager()
        load()
        requestPermissions(arrayOf("android.permission.POST_NOTIFICATIONS"), 1)
        if (!granted) startActivity(Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:$packageName")))
    }

    private fun load() = web.loadUrl("file:///android_asset/web/src/index.html")
    private fun js(s: String) = runOnUiThread { web.evaluateJavascript(s, null) }

    override fun onResume() {
        super.onResume()
        stopService(Intent(this, PlayService::class.java))
        if (!granted && Environment.isExternalStorageManager()) { granted = true; load() }
        else js("window.lpResume&&lpResume()")
    }
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); intent = i; opened()?.let { js("openPaths([${JSONObject.quote(it)}],true)") } }
    @Deprecated("") override fun onBackPressed() = js("lpBack()")
    override fun onDestroy() { command = null; stopService(Intent(this, PlayService::class.java)); web.destroy(); super.onDestroy() }
    override fun onPictureInPictureModeChanged(on: Boolean, c: android.content.res.Configuration) {
        super.onPictureInPictureModeChanged(on, c); js("document.body.classList.toggle('pip',$on)")
    }

    /** File được mở từ app khác ("Mở bằng"). */
    private fun opened(): String? {
        val u = intent?.data ?: return null
        if (u.scheme == "file") return u.path
        return runCatching { contentResolver.query(u, arrayOf("_data"), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null } }.getOrNull()
    }

    private fun thumb(path: String): File {
        val f = File(path)
        return File(lib.data, "thumbs/" + "$path|${f.length()}|${f.lastModified()}".hashCode().toUInt() + ".jpg")
    }

    inner class Bridge {
        @JavascriptInterface fun read(name: String): String = lib.read(name) ?: "null"
        @JavascriptInterface fun write(name: String, text: String) = lib.write(name, text)
        @JavascriptInterface fun initial(): String = JSONArray(listOfNotNull(opened())).toString()
        @JavascriptInterface fun background() = runOnUiThread {
            startForegroundService(Intent(this@MainActivity, PlayService::class.java)); moveTaskToBack(true); Unit
        }
        @JavascriptInterface fun quit() = runOnUiThread { finishAndRemoveTask() }
        @JavascriptInterface fun pip() = runOnUiThread { enterPictureInPictureMode(PictureInPictureParams.Builder().build()); Unit }
        @JavascriptInterface fun fullscreen() = runOnUiThread {
            full = !full
            requestedOrientation = if (full) ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE else ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
            window.insetsController?.apply {
                systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                if (full) hide(WindowInsets.Type.systemBars()) else show(WindowInsets.Type.systemBars())
            }
        }
        /** Việc nặng chạy ở luồng riêng rồi trả kết quả cho JS. */
        @JavascriptInterface fun call(id: Int, method: String, arg: String) {
            thread {
                val r: Any? = runCatching { run(method, JSONArray(arg)) }.getOrNull()
                js("lpDone($id,${JSONArray().put(r ?: JSONObject.NULL)}[0])")
            }
        }
        private fun run(m: String, a: JSONArray): Any? = when (m) {
            "scan" -> lib.scan()
            "hide" -> lib.hide(a.getString(0), a.getBoolean(1))
            "expand" -> a.getJSONArray(0).let { p -> JSONArray((0 until p.length()).map { File(p.getString(it)) }
                .flatMap { if (it.isDirectory) lib.walk(it, it.path.startsWith(lib.vault.path)) else listOf(it).filter { f -> f.isFile && lib.isMedia(f) } }.map { it.path }) }
            "exists" -> File(a.getString(0)).exists()
            "text" -> File(a.getString(0)).takeIf { it.isFile && it.length() < 10_000_000 }?.readText()
            "save" -> File(a.getString(0)).let { it.parentFile!!.mkdirs(); it.writeBytes(Base64.decode(a.getString(1), Base64.DEFAULT))
                // báo cho app Ảnh biết có ảnh chụp mới
                if ("/Screenshots/" in it.path) android.media.MediaScannerConnection.scanFile(this@MainActivity, arrayOf(it.path), null, null)
                it.path }
            "load" -> Base64.encodeToString(File(a.getString(0)).readBytes(), Base64.NO_WRAP)
            "delete" -> File(a.getString(0)).deleteRecursively()
            "list" -> JSONArray(File(a.getString(0)).list().orEmpty().toList())
            "thumbPath" -> thumb(a.getString(0)).path
            "thumb" -> thumb(a.getString(0)).let { out ->
                if (!out.exists()) MediaMetadataRetriever().use { r ->
                    r.setDataSource(a.getString(0))
                    val art = r.embeddedPicture
                    val bmp = if (art != null) android.graphics.BitmapFactory.decodeByteArray(art, 0, art.size)
                        else r.getScaledFrameAtTime(-1, MediaMetadataRetriever.OPTION_CLOSEST_SYNC, 320, 320)
                    if (bmp != null) { out.parentFile!!.mkdirs(); out.outputStream().use { bmp.compress(Bitmap.CompressFormat.JPEG, 82, it) } }
                }
                if (out.exists()) out.path else null
            }
            else -> null
        }
    }
}
