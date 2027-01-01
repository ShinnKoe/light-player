package com.lightplayer.app
import org.json.*
import java.io.File

/** Kho video, quét máy và dữ liệu (playlist, cài đặt) đều nằm trong <bộ nhớ>/LightPlayer. */
class Library(val vault: File, private val roots: List<File>) {
    val data = File(vault, ".data")
    private val exts = "mp4 mkv webm m4v mov avi ogv ogg mp3 m4a flac wav opus ts".split(" ").toSet()

    fun isMedia(f: File): Boolean {
        val e = f.extension.lowercase()
        if (e !in exts) return false
        val h = ByteArray(377)
        val n = runCatching { f.inputStream().use { it.read(h) } }.getOrDefault(0)
        val head = String(h, 0, maxOf(n, 0), Charsets.ISO_8859_1)
        // chặn file đội lốt; .ts phải đúng là MPEG-TS
        if (listOf("MZ", "\u007fELF", "PK\u0003\u0004", "Rar!", "#!", "<!", "<html", "<script").any { head.startsWith(it) }) return false
        return e != "ts" || (n == 377 && head[0] == 'G' && head[188] == 'G' && head[376] == 'G')
    }

    fun walk(dir: File, hidden: Boolean): List<File> = dir.listFiles().orEmpty().sortedBy { it.name.lowercase() }.flatMap {
        when {
            it.name == ".data" || it.name == "Android" || (!hidden && it.name.startsWith(".")) -> emptyList()
            it.isDirectory -> if (it == vault && !hidden) emptyList() else walk(it, hidden)
            isMedia(it) -> listOf(it)
            else -> emptyList()
        }
    }

    fun read(name: String) = File(data, name).takeIf { it.isFile }?.readText()
    fun write(name: String, text: String) {
        val f = File(data, name); f.parentFile!!.mkdirs()
        val t = File(f.path + ".tmp"); t.writeText(text); t.renameTo(f)
    }

    /** Di chuyển, không ghi đè; khác ổ (thẻ SD) thì chép rồi xoá. */
    private fun move(src: File, dir: File, name: String): File? {
        dir.mkdirs()
        var to = File(dir, name); var n = 1
        while (to.exists()) to = File(dir, "${name.substringBeforeLast('.')} (${n++}).${name.substringAfterLast('.')}")
        if (!src.renameTo(to)) {
            if (runCatching { src.copyTo(to) }.isFailure || to.length() != src.length()) { to.delete(); return null }
            src.delete()
        }
        for (s in listOf("srt", "vtt")) File(src.path.substringBeforeLast('.') + ".$s").let {
            if (it.isFile) it.renameTo(File(to.path.substringBeforeLast('.') + ".$s"))
        }
        return to
    }

    /** Sửa đường dẫn trong playlist và phiên sau khi file đổi chỗ. */
    private fun remap(old: String, new: String) {
        val q = { s: String -> JSONObject.quote(s) }
        (File(data, "playlists").listFiles().orEmpty().toList() + File(data, "session.json")).forEach {
            if (it.isFile) it.writeText(it.readText().replace(q(old), q(new)))
        }
    }

    fun hide(path: String, on: Boolean): String? {
        val src = File(path)
        val origins = JSONObject(read("origins.json") ?: "{}")
        val to = if (on) move(src, vault, "." + src.name.trimStart('.'))
            else move(src, File(origins.optString(path, File(vault.parentFile, "Movies").path)), src.name.trimStart('.'))
        to ?: return null
        if (on) origins.put(to.path, src.parent) else origins.remove(path)
        write("origins.json", origins.toString()); remap(path, to.path)
        return to.path
    }

    fun scan(): JSONArray {
        vault.mkdirs()
        // Video chép tay vào kho cũng được tự thêm dấu .
        walk(vault, true).filter { !it.name.startsWith(".") }.forEach { f ->
            move(f, f.parentFile!!, "." + f.name)?.let { remap(f.path, it.path) }
        }
        val out = JSONArray()
        walk(vault, true).forEach { out.put(JSONObject().put("p", it.path).put("v", true)) }
        roots.flatMap { walk(it, false) }.forEach { out.put(JSONObject().put("p", it.path).put("v", false)) }
        return out
    }
}
