# LightPlayer

Trình xem video và nghe nhạc nhẹ, có playlist và chạy nền.

| Nền tảng | Thư mục | Trạng thái |
|---|---|---|
| Windows | [`Windows/`](Windows/README.md) | 1.5.3 |
| Android | [`Android/`](Android/README.md) | 1.5.4 (Android 11 trở lên) |

## Tải về

Ở trang **Releases**: Windows là `LightPlayer-Setup-x.y.z.exe`, Android là `LightPlayer-x.y.z.apk`.

## Có trong cả hai bản
- Playlist có thumbnail, phụ đề, nhớ vị trí đang xem.
- Kho video ẩn (chỉ ẩn, không mã hoá).
- Xem trước khi tua trên thanh thời gian.

## Tự build
- Cả hai: `build-all.bat`
- Windows: `Windows/build-setup.bat` (cần Node.js LTS)
- Android: `Android/build-apk.bat` (cách cài môi trường: [Android/README.md](Android/README.md))

Mỗi bản có số phiên bản riêng: Windows ở `Windows/package.json`, Android ở `Android/version.txt`.
Push lên `main` sẽ tạo release với tag theo giờ Việt Nam (`vYYYY.MM.DD-HHMM`), gồm cả hai file.
