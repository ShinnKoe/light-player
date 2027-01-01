# LightPlayer

Trình xem video và nghe nhạc nhẹ, có playlist và chạy nền.

| Nền tảng | Thư mục | Trạng thái |
|---|---|---|
| Windows | [`Windows/`](Windows/README.md) | 1.4.0 |
| Android | [`Android/`](Android/README.md) | 1.5.1 (Android 11 trở lên) |

## Tải về

Ở trang **Releases**: Windows là `LightPlayer-Setup-x.y.z.exe`, Android là `LightPlayer-x.y.z.apk`.

## Tự build

Chạy `Windows/build-setup.bat` (cần Node.js LTS).

Android: `gradle -p Android assembleRelease` (JDK 17, Android SDK 35, Gradle 8.9). Số phiên bản lấy từ `Windows/package.json`.
