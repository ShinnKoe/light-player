# LightPlayer

Trình xem video và nghe nhạc nhẹ cho Windows, chạy bằng Electron. Mở nhanh, có playlist và chạy nền.

## Cài đặt

Tải `LightPlayer-Setup-x.y.z.exe` ở trang **Releases** rồi chạy. Không cần quyền admin.

Bộ cài chưa có chữ ký số nên Windows SmartScreen có thể cảnh báo: bấm **More info** > **Run anyway**.

## Tính năng

- Mở một hoặc nhiều file, cả thư mục, kéo thả, "Open with".
- Danh sách **Đang phát**: tìm kiếm, sắp xếp, kéo đổi thứ tự, ngẫu nhiên, lặp.
- **Playlist đã lưu**: bìa kiểu thư mục (hoặc ảnh tự chọn), tên, mô tả (tùy chọn), mỗi playlist là một file `.json` chứa đường dẫn video.
- **Chạy nền** ở khay hệ thống, điều khiển bằng menu khay hoặc phím media.
- Nhớ vị trí đang xem, mở lại phiên trước, hẹn giờ tắt.
- Phụ đề `.srt` / `.vtt`: chỉnh cỡ chữ, màu, nền, độ trễ.
- **Bảng mini** (phím `U`): cửa sổ nhỏ luôn trên cùng để nghe nhạc.
- Nhập / xuất playlist `.m3u`, `.m3u8`.
- Playlist hiện thumbnail từng video.
- **Kho video ẩn**: chuyển video vào `Videos\LightPlayer`, thêm `.` đầu tên và bật thuộc tính Hidden. Đây là ẩn, không phải mã hoá.
- **Đang xem dở**: xem tiếp các video gần đây.
- **Chỉnh hình**: xoay, lật, phóng to, độ sáng, tương phản (trong Cài đặt; ảnh chụp khung hình vẫn lấy hình gốc).
- Tốc độ 0.25x đến 4x, lặp đoạn A-B, tua từng khung hình, âm lượng tới 200%.
- Preview trên thanh tua, thumbnail, chụp khung hình, hình trong hình, luôn trên cùng.

## Phím tắt

| Phím | Chức năng |
|---|---|
| `Space` / `K` | Phát / tạm dừng |
| `←` / `→` | Tua theo bước đã chọn (giữ `Shift`: gấp 3) |
| `↑` / `↓` | Âm lượng |
| `M` | Tắt / bật tiếng |
| `R` | Xoay video 90° |
| `Ctrl + Alt + ← / →` | Tua lùi / tới (cả khi ở ngoài app) |
| `F` / nhấp đúp | Toàn màn hình |
| `N` / `P` | Bài sau / trước |
| `[` / `]` / `\` | Giảm / tăng tốc độ / về 1x |
| `,` / `.` | Lùi / tiến 1 khung hình |
| `A` | Lặp đoạn A-B |
| `S` | Chụp khung hình |
| `I` | Hình trong hình |
| `B` | Chạy nền |
| `L` | Ẩn / hiện danh sách đang phát |
| `T` | Luôn trên cùng |
| `C` | Nạp phụ đề |
| `O` / `Ctrl+O` | Mở file / thư mục |
| `Ctrl+W` | Thoát |
| `Esc` | Đóng hộp thoại, thoát toàn màn hình |

## Phím tắt toàn hệ thống

Dùng được cả khi ở ngoài app, đổi hoặc tắt trong **Cài đặt**.

| Phím mặc định | Chức năng |
|---|---|
| `Ctrl+Alt+Space` | Phát / tạm dừng |
| `Ctrl+Alt+N` / `P` | Bài sau / trước |
| `Ctrl+Alt+PageUp` / `PageDown` | Tăng / giảm âm lượng |
| `Ctrl+Alt+M` | Tắt / bật tiếng |
| `Ctrl+Alt+B` | Ẩn xuống nền / mở lại |

## Bảo vệ

- File đuôi video/nhạc nhưng thật ra là chương trình, script hay file nén sẽ bị chặn và cảnh báo.
- Chặn chuyển trang, mở cửa sổ mới, xin quyền; bản cài không cho dùng `LightPlayer.exe` để chạy mã.
- Đây không phải phần mềm diệt virus và không chặn được file khai thác lỗi bộ giải mã.

## Dữ liệu

Nằm ở `%APPDATA%\LightPlayer` (cài đặt, phiên, playlist, thumbnail, ảnh chụp trong `screenshots`). Cập nhật app không mất dữ liệu; khi gỡ sẽ hỏi có xóa không.

## Tự build

Cần [Node.js](https://nodejs.org) LTS.

- `run-dev.bat`: chạy thử.
- `build-setup.bat`: bộ cài ở `dist\`.

## Phát hành

1. Sửa `version` trong `package.json` và `package-lock.json` (chỉ khi bản Windows thay đổi; Android dùng `Android/version.txt`).
2. Sửa nội dung trong `.github/release-notes.md`.
3. Push lên `main` (hoặc chạy tay workflow). Mỗi lần tạo một release mới, tag `vYYYY.MM.DD-HHMM` theo giờ Việt Nam.

## Lưu ý

- Một số file `.avi` / `.mkv` dùng codec cũ có thể không phát được.
- H.265/HEVC phụ thuộc card đồ họa của máy.
