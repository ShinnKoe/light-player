# LightPlayer cho Android

Dùng chung giao diện với bản Windows (`Windows/src`), thêm cầu nối Kotlin. Cần Android 11+ và quyền **Truy cập mọi tệp**.

- Mở app là thấy video trong máy và thẻ SD (không gồm nhạc, thêm nhạc qua playlist). Nhấn giữ để chọn.
- **Kho video ẩn**: chỉ hiện video đã cất, thoát kho thì về danh sách thường.
- **Cất vào kho**: chuyển file vào `LightPlayer/` ở bộ nhớ chung và thêm `.` đầu tên để app khác không thấy. Chép tay vào thư mục này cũng được tự thêm `.`. **Bỏ khỏi kho** trả về chỗ cũ.
- Đây là ẩn, không phải mã hoá: trình quản lý tệp bật "hiện file ẩn" vẫn thấy.
- Gỡ app không mất kho, playlist và cài đặt: `LightPlayer/.data/settings.json` (cài đặt) và `state.json` (âm lượng, vị trí xem dở). Cài lại và cấp quyền là dùng tiếp.

## Khi xem video
- Chạm vào video để ẩn/hiện điều khiển; phát/dừng bằng nút giữa màn hình. Đang phát thì điều khiển tự ẩn sau 3 giây.
- Chạm 2 lần bên trái/phải để tua 5/10/15 giây (**Cài đặt → Bước tua**, mặc định 10), chạm tiếp để cộng dồn.
- Kéo thanh tua: video chạy theo, kèm khung xem trước thu nhỏ.
- Playlist hiện thumbnail từng video.
- Nút chụp khung hình mờ ở góc trên bên phải, hiện khi đang xem và tạm ẩn khi mở bảng điều khiển (tắt được trong Cài đặt). Ảnh lưu vào `LightPlayer/Screenshots`.

## Khác bản Windows
- Không có phím tắt toàn hệ thống, luôn trên cùng, kéo thả, xem trước trong danh sách khi di chuột. Bảng mini thay bằng Picture-in-Picture.
- Phụ đề chọn tay, ảnh bìa, `.m3u` lấy từ thư mục `Download`.
- Định dạng phát được tuỳ máy (WebView); AVI, AC3, HEVC có thể không chạy.

## Ký APK
Đặt secrets `ANDROID_KEYSTORE_B64` và `ANDROID_KEYSTORE_PASSWORD` (alias `lightplayer`). Thiếu thì APK ký bằng khoá debug, mỗi lần build một khoá khác nên phải gỡ bản cũ mới cài được.

    keytool -genkeypair -keystore lp.jks -alias lightplayer -keyalg RSA -validity 10000
    base64 -w0 lp.jks

## Build trên Windows
Cần một lần:
1. JDK 17 ([Adoptium](https://adoptium.net/temurin/releases/?version=17)), bật **Set JAVA_HOME**.
2. [Android command line tools](https://developer.android.com/studio#command-line-tools-only) (hoặc Android Studio), gói `platform-tools`, `platforms;android-35`, `build-tools;34.0.0`.
3. Gradle 8.9: `build-apk.bat` tự tải nếu chưa có ở `C:\Gradle\gradle-8.9`.

Sau đó bấm đúp `build-apk.bat`. APK nằm ở `Android\dist\LightPlayer-x.y.z.apk`.
