# Tiếng Trung Minh Thư

Trang giới thiệu lớp tiếng Trung HSK 1–4 của cô Minh Thư, gồm lộ trình học chi tiết, phản hồi học viên, trò chơi học thử 24 câu và thông tin liên hệ.

## Cấu trúc thư mục

```text
.
├── index.html                          # Trang đơn 7 tab & khai báo bảo mật CSP
├── README.md                           # Tài liệu cấu trúc mã nguồn
└── assets/
    ├── audio/
    │   └── su-thanh-hoa.mp3            # Nhạc nền bài Sứ Thanh Hoa
    ├── css/
    │   ├── style.css                   # Giao diện chính, bảng màu Đỏ-Vàng & responsive
    │   ├── site-shell.css              # Thanh tab, chủ đề theo mùa & hiệu ứng chúc mừng
    │   └── experience.css              # Trang trí lễ hội, nút nhạc nền & không gian học thử
    ├── images/
    │   ├── brand/
    │   │   ├── favicon.svg             # Logo vector con dấu chữ 明 (SVG)
    │   │   ├── favicon.png             # Biểu tượng con dấu chữ 明 (64×64 PNG)
    │   │   ├── apple-touch-icon.png    # Biểu tượng màn hình chính iOS/Android (180×180)
    │   │   └── zalo-qr.png             # Mã QR liên hệ Zalo trực tiếp của cô Minh Thư
    │   ├── decor/
    │   │   ├── china-top-wall.svg      # Minh họa thủy mặc đầu trang
    │   │   └── china-bottom-scroll.svg # Tranh cuộn Vạn Lý Trường Thành cuối trang
    │   ├── feedback/
    │   │   └── feedback-01..06.jpg     # Bộ 6 ảnh cảm nhận & bài viết học viên
    │   └── teacher/
    │       └── teacher-minh-thu-cutout.webp # Ảnh chân dung giáo viên đã tách nền
    └── js/
        ├── lesson-bank.js              # 24 câu giao tiếp HSK 1 theo 6 chủ đề
        ├── lesson-effects.js           # Âm thanh ngũ cung gảy dây khi trả lời
        ├── lesson.js                   # Logic trò chơi 5 câu, chấm điểm & tung hoa
        ├── site-music.js               # Trình phát MP3 + nhạc cổ phong Web Audio dự phòng
        ├── site-tabs.js                # Chuyển 7 tab mượt, gõ chữ & hộp phóng to ảnh (Lightbox)
        ├── site-theme.js               # Chủ đề theo mùa & lễ hội (âm/dương lịch Việt Nam)
        └── site-weather.js             # Ánh sáng ban ngày/tối theo thời tiết & giờ TP.HCM
```

## Bảo mật & Tương thích trình duyệt

- **Content Security Policy & Referrer**: Khai báo chặt chẽ trong `index.html` (`default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `strict-origin-when-cross-origin`), toàn bộ liên kết ngoài đều dùng `rel="noopener noreferrer"`.
- **Kiểm tra dữ liệu đầu vào**: Đường dẫn âm thanh (`site-music.js`) và ảnh phóng to (`site-tabs.js`) đều được kiểm tra bằng biểu thức chính quy chỉ cho phép tệp nội bộ hợp lệ.
- **Tương thích đa trình duyệt (Chrome, Edge, Firefox, Safari)**:
  - Có fallback cho `100vh` / `100dvh`, `overflow-x: hidden` / `clip`, `-webkit-backdrop-filter`, `window.scrollTo`, `AbortController` hết hạn yêu cầu thời tiết, `<dialog>` fallback và bảo vệ `sessionStorage` ở chế độ riêng tư.
  - Không để `src=""` rỗng trên thẻ ảnh lightbox (tránh trình duyệt gọi nhầm trang chủ làm ảnh) và có `favicon.svg` nội bộ để tránh lỗi 404.

## Xem trang

Mở `index.html` qua máy chủ tĩnh hoặc GitHub Pages (`https://pipipepea.github.io/MT_WEB/`). Lưu HTML, CSS và JavaScript dưới dạng UTF-8 để giữ đúng dấu tiếng Việt và chữ Hán.
