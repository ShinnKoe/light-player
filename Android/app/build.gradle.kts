plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }
// Phiên bản lấy từ bản Windows để luôn khớp
val ver = Regex("\"version\"\\s*:\\s*\"([^\"]+)\"").find(file("../../Windows/package.json").readText())!!.groupValues[1]
val (a, b, c) = ver.split(".").map { it.toInt() }
val ks: String? = System.getenv("KEYSTORE_FILE")
android {
    namespace = "com.lightplayer.app"
    compileSdk = 35
    defaultConfig {
        applicationId = "com.lightplayer.app"
        minSdk = 30; targetSdk = 34
        versionName = ver
        versionCode = (a * 10000 + b * 100 + c) * 1000 + (System.getenv("GITHUB_RUN_NUMBER")?.toInt() ?: 0) % 1000
    }
    signingConfigs { if (ks != null) create("release") {
        storeFile = file(ks); storePassword = System.getenv("KEYSTORE_PASSWORD")
        keyAlias = "lightplayer"; keyPassword = System.getenv("KEYSTORE_PASSWORD")
    } }
    buildTypes { release { signingConfig = signingConfigs.getByName(if (ks != null) "release" else "debug") } }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("web"))
}
val copyWeb = tasks.register<Sync>("copyWeb") {
    filteringCharset = "UTF-8"
    into(layout.buildDirectory.dir("web"))
    from("../../Windows/src") {
        include("index.html", "features.css", "features.js"); into("web/src")
        filesMatching("index.html") { filter { l: String -> when {
            l.startsWith("<script>") -> "<link rel=\"stylesheet\" href=\"android.css\"><script src=\"android.js\"></script>\n$l"
            l.startsWith("const base=") -> "const base=p=>p.split('/').pop().replace(/^\\./,'');"
            l.startsWith("const toURL=") -> "const toURL=p=>'file://'+encodeURI(p).replace(/#/g,'%23').replace(/\\?/g,'%3F');"
            else -> l.replace("<script src=\"extras.js\"></script>", "")
        } } }
    }
    from("../../Windows/assets") { include("logo.png"); into("web/assets") }
    from("src/web") { into("web/src") }
}
tasks.named("preBuild") { dependsOn(copyWeb) }
