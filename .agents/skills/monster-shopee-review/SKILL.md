---
name: monster-shopee-review
description: Rà soát toàn bộ mã nguồn Monster Shopee, giải thích kiến trúc, đối chiếu tài liệu với mã và cập nhật hướng dẫn dự án khi được yêu cầu. Dùng cho việc tiếp nhận dự án, kiểm tra kiến trúc sau refactor hoặc làm mới kiến thức cho Codex.
---

# Rà soát dự án Monster Shopee

Bắt đầu từ thư mục có `AGENTS.md` và `package.json`. Các đường dẫn dưới đây tính từ đó. Phân biệt hai phạm vi.

- **Rà soát** là mặc định. Đọc và báo cáo, giữ nguyên tệp, tránh lệnh tạo đầu ra hoặc cài thư viện.
- **Cập nhật** khi người dùng muốn ghi lại kiến thức. Chỉ sửa tài liệu và chỉ mục theo yêu cầu. Giữ thay đổi sẵn có của người dùng. Không sửa gameplay, cập nhật phụ thuộc hoặc triển khai game trong nhiệm vụ tài liệu.

## 1. Xác định phạm vi thực tế

Đọc `AGENTS.md`, `README.md`, `docs/architecture.md`, `docs/codex.md`, `package.json`, cấu hình TS/Vite và `tools/`. Kiểm tra trạng thái Git nếu có. Liệt kê cả tệp nguồn mới chưa được theo dõi. Kiểm tra tên tệp trước khi đọc. Bỏ qua thư viện cài đặt, bản build, dữ liệu riêng, tệp bí mật và nội dung nhị phân. Xem nguồn gốc, cách dùng và giấy phép tài nguyên qua mã và văn bản.

Nếu TypeScript đã cài, chạy `npm run context:check` và so với `docs/code-map.md`. Khi chỉ mục thiếu hoặc lỗi thời, dùng danh sách hiện tại trên đĩa. Kiểm tra cả thư mục hoặc định dạng mới chưa được công cụ liệt kê. Nếu thiếu công cụ ở chế độ chỉ đọc, tiếp tục đọc mã và ghi rõ giới hạn.

## 2. Đọc theo luồng

Chia thành từng nhóm vừa với ngữ cảnh, theo dõi tệp đã đọc và tệp còn thiếu. Dùng chỉ mục để định hướng, mở trực tiếp các phần triển khai. Với mỗi nhóm, ghi nhận đầu vào, trạng thái thay đổi, đầu ra, nơi gọi, điều kiện biên và kiểm thử. Đối chiếu toàn bộ nguồn, CSS, HTML, test và công cụ trước khi kết luận đã rà soát đầy đủ.

1. Đọc `index.html`, `src/main.ts`, `core/`, `game/` dưới `src/`. Lần theo khởi tạo, cập nhật, vẽ, tạm dừng, kết thúc và chơi lại.
2. Theo dõi `input/` → `hunter/` → `combat/` → `wyvern/` và cấu hình `content/`. Kiểm tra đổi hướng, giữ/thả, thời gian, sát thương, cắt đuôi, đòn kết liễu và các nhánh theo chỉ số vũ khí.
3. Ghép hành vi với hình vẽ ở `hunter/`, `weapons/`, `wyvern/`, `effects/`, `world/`, `scenes/`. Đối chiếu các ID, CSS, HUD và lớp chặn chuột ở `ui/`, `styles/` và HTML.
4. Đọc `tests/`, kể cả `support/`. Xác định điều test thực sự kiểm tra và điều chỉ có thể xác nhận trong trình duyệt. Đọc mọi module còn lại, kể cả module chưa có import. Đối chiếu hai đầu ra build với `tools/offline.mjs`.

## 3. Kết luận và lưu khi có yêu cầu

- Nêu phát hiện theo mức ảnh hưởng. Dẫn đường dẫn và tên hàm, bằng chứng, cách tái hiện hoặc test. Phân biệt hành vi đã xác minh, rủi ro và đề xuất.
- Khi cập nhật, giữ `AGENTS.md` ngắn cho quy ước chung. Ghi luồng và ràng buộc liên module trong `docs/architecture.md`, lệnh bắt đầu trong README, quy trình Codex trong `docs/codex.md`. Tránh lặp lại hằng số dễ đổi. Quy tắc mới cần có căn cứ từ mã, test hoặc quyết định của người dùng.
- Xem xét thay đổi trước khi chạy `npm run context:update`. Dùng `npm run context:check` xác nhận kết quả. Không chỉnh tay chỉ mục. Kiểm tra đường dẫn, diff và chạy test phù hợp. Nếu chỉ đọc hoặc thiếu công cụ, ghi rõ lệnh chưa chạy.
- Báo cáo phạm vi quét, các tệp đã đổi nếu có, kết quả kiểm tra và điểm chưa xác minh. Không suy diễn rằng quét cú pháp đồng nghĩa với kiểm thử hành vi.
