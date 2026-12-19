# Monster Shopee · Hướng dẫn làm việc trong dự án

Game săn Wyvern trên PC dùng Canvas 2D, JavaScript và TypeScript, đóng gói bằng Vite. Trao đổi với người dùng bằng tiếng Việt trừ khi họ yêu cầu khác. Giữ chữ trên giao diện và chú thích mã theo tiếng Anh hiện có.

## Trước khi sửa

1. Đọc [kiến trúc](docs/architecture.md) và tra [chỉ mục](docs/code-map.md) theo tính năng. Kiểm tra thay đổi cục bộ nếu dùng Git. Giữ nguyên phần người dùng đang làm.
2. Mở mã thực thi, nơi gọi và test liên quan. Nếu tài liệu mâu thuẫn với mã, xác minh lại rồi nêu khác biệt. Khi được yêu cầu rà soát toàn dự án, dùng quy trình `$monster-shopee-review` trong `.agents/skills/monster-shopee-review/SKILL.md`.
3. Chỉ sửa phạm vi được yêu cầu. Xác định cách tái hiện lỗi hoặc tiêu chí kiểm tra trước khi thay đổi hành vi.

## Các ràng buộc cần giữ trừ khi yêu cầu thay đổi

- Sửa nguồn trong `src/` và `index.html` gốc. `dist/` và `dist-offline/` được sinh khi build. Duy trì bản HTML mở độc lập, không có âm thanh, CDN hay yêu cầu mạng lúc chơi. Giữ font Cherry Bomb One và giấy phép OFL.
- Dùng import tương đối có đuôi tệp cho module game. Tránh vòng phụ thuộc. Để luật tính toán trong module thuần khi có thể. Thông số chung đặt trong `src/content/`.
- Với co-op, xem [luồng phòng và triển khai](docs/coop.md). Giữ luật trận ở lớp mô phỏng Node có thẩm quyền. `api/` và `server/` xử lý kết nối, phòng và lưu trạng thái. Bản HTML độc lập giữ chế độ solo.
- Khởi tạo dữ liệu mới mỗi trận qua `game/actors.ts` và `game/hunt.js` dưới `src/`. Dùng `game/encounter.js` cho trình duyệt và `game/match.js` cho Node.js. Cập nhật gameplay và khớp theo bước mô phỏng. Vẽ lại khung hình không được gây thêm sát thương hay tiến đồng hồ. Giữ hành vi pause, hitstop và menu vòng.
- Thứ tự `ARMS` liên kết điều khiển, trạng thái, tạo hình, HUD và menu. Kiểm tra cả hai hướng đánh. Dùng `session.rig` chung cho hình Wyvern và vùng trúng đòn. Sát thương thống kê bằng đúng HP bị trừ.
- Xem phím mặc định trong README và ngữ cảnh đặc biệt ở [kiến trúc](docs/architecture.md). Giữ A/D đổi hướng khi đang đánh, Tab/X giữ để mở và thả để chọn. HUD chiến đấu cho chuột đi xuyên qua, ngoại trừ các nút tương tác đã có.
- Giữ cân bằng `save()` và `end()` trong Canvas. Dùng lại lớp vẽ tĩnh. Kiểm tra hiệu ứng ở cả hai chế độ chất lượng nếu có thay đổi đồ họa.

## Trước khi bàn giao

- Node.js 24, cài lần đầu bằng `npm ci`. Chạy test gần thay đổi, ví dụ `node --test tests/controls.test.mjs`. Thêm test hồi quy khi sửa lỗi logic. Chạy `npm run check` sau thay đổi mã hoặc cấu hình build.
- Với UI, animation, cảm giác chiến đấu, thử trong trình duyệt bằng `npm run dev`. Test mô phỏng không đo chất lượng hình ảnh hay FPS. Báo rõ những gì đã kiểm tra và phần còn bỏ ngỏ.
- Khi sửa tệp được lập chỉ mục, chạy `npm run context:check`, xem danh sách thay đổi, rồi `npm run context:update` và kiểm tra lại. Khi thay đổi luồng, quy ước hoặc lệnh, cập nhật cả tài liệu viết tay tương ứng. Nếu nhiệm vụ chỉ đọc, chỉ báo chỗ lệch.
- Chỉ thêm quyết định lâu dài đã được xác nhận vào hướng dẫn. Không lưu khóa, dữ liệu cá nhân, hội thoại hoặc nhật ký từng phiên. Không tự xuất bản game.
