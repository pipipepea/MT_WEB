# Tiếng Trung Minh Thư

Trang giới thiệu lớp tiếng Trung HSK 1–4 của cô Minh Thư, có phần chọn mục tiêu và trò học thử.

## Cấu trúc

- `index.html` — nội dung trang và bố cục.
- `assets/css/style.css` — giao diện, màu sắc và quy tắc hiển thị trên thiết bị di động.
- `assets/css/site-shell.css` — kiểu tab, màu theo mùa và hiệu ứng chúc mừng.
- `assets/css/experience.css` — trang trí dịp lễ, hiệu ứng xuất hiện và nút âm thanh góc trang.
- `assets/js/lesson-bank.js` — 24 câu giao tiếp HSK 1 theo 6 chủ đề dành cho người mới. Mỗi câu dùng cho đủ các kiểu bài.
- `assets/js/lesson.js` — trò chơi 5 câu mỗi lượt không trùng lặp, điểm số, chuỗi đúng, phát âm tiếng Trung, hiệu ứng tung hoa toàn màn hình và bảng thành tích cuối lượt.
- `assets/js/lesson-effects.js` — bật, tắt và phát âm thanh dây gảy của bài học.
- `assets/js/site-music.js` — phát nhạc nền bài *Sứ Thanh Hoa* từ tệp `assets/audio/su-thanh-hoa.mp3` (tự động chuyển sang cổ tranh + sáo trúc ngũ cung qua Web Audio API nếu thiếu tệp).
- `assets/js/site-weather.js` — đọc thời tiết TP.HCM từ wttr.is (wttr.in dự phòng), cập nhật khoảng 30 phút một lần khi trang hiển thị. Khi mất kết nối, ánh sáng chuyển theo giờ TP.HCM.
- `assets/js/site-tabs.js` — chuyển tab, điều hướng bàn phím, hộp xem phóng to ảnh phản hồi và căn vị trí liên kết khi thanh đầu trang được ghim.
- `assets/js/site-theme.js` — chọn màu và câu tiếng Trung theo mùa hoặc ngày lễ, dựa trên giờ Việt Nam. Tết Nguyên đán và Trung thu dùng lịch âm có sẵn của trình duyệt, có thể ghi đè ngày khi lịch Việt Nam khác. Mùng 1 Tết Đinh Mùi dùng ngày 6/2/2027 theo [thông báo của Bộ Nội vụ](https://moha.gov.vn/nghi-quyet-tw4/tin-tuc/thong-bao-lich-nghi-tet-am-lich-quoc-khanh-nam-2027---id19741).
- `assets/audio/su-thanh-hoa.mp3` — nhạc nền *Sứ Thanh Hoa*.
- `assets/images/feedback-01.jpg`–`feedback-06.jpg` — bộ 6 ảnh phản hồi và thành quả của học viên trong mục giới thiệu.
- `assets/images/teacher-minh-thu-cutout.webp` — ảnh giáo viên đã tách nền, chạy viền bo vàng-kem và tối ưu dung lượng (từ bản gốc `teacher-minh-thu.jpg`).
- `assets/images/china-top-wall.svg`, `assets/images/china-bottom-scroll.svg` — tranh vector phong cách thư pháp – thủy mặc Vạn Lý Trường Thành và kiến trúc Trung Hoa cho đầu trang và cuối trang.

## Xem trang

Mở `index.html` bằng trình duyệt có bật JavaScript để chơi. Trang không cần cài thêm thư viện hay chạy máy chủ. Lưu HTML, CSS và JavaScript dưới dạng UTF-8 để giữ đúng dấu tiếng Việt và chữ Hán.
