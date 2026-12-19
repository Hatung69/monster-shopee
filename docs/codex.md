# Dùng Codex để phát triển Monster Shopee

## Mở dự án lần đầu

1. Giải nén đầy đủ, kể cả thư mục ẩn `.agents`. Mở thư mục `monster-shopee` chứa [AGENTS.md](../AGENTS.md) và [package.json](../package.json) làm thư mục làm việc của Codex. Nếu chưa dùng Git, mở đúng thư mục này mỗi lần.
2. Dùng Node.js 24, chạy `npm ci` khi cài lần đầu. Chạy `npm run context:check` để đối chiếu chỉ mục với mã ở máy bạn. Dùng `npm run dev` nếu muốn chơi thử.
3. Mở một phiên Codex mới. Thử hỏi “Bạn đã đọc hướng dẫn dự án nào? Hãy chỉ ra nơi xử lý A/D khi đang đánh và test tương ứng. Chưa sửa file.” Đối chiếu với `src/input/commands.js`, `src/hunter/controller.js` và `tests/controls.test.mjs`.

Nếu đã chỉnh bản local trước đó, giải nén vào thư mục khác. So sánh và gộp `AGENTS.md`, `.agents/skills/monster-shopee-review/`, `docs/`, `tools/code-map.mjs` và phần hướng dẫn trong README. Thêm hai lệnh `context:check`, `context:update` từ `scripts` trong package.json. Chạy quy trình cập nhật dưới đây trên phiên bản của bạn. Tránh chép đè các tệp đã có thay đổi riêng.

## Lưu thông tin ở đâu?

| Tệp | Nội dung | Khi cập nhật |
| --- | --- | --- |
| [AGENTS.md](../AGENTS.md) | Quy ước ngắn mà Codex đọc khi bắt đầu ở gốc dự án | Khi thống nhất một quy ước lâu dài |
| [architecture.md](architecture.md) | Luồng chạy, trạng thái, chỗ dễ lỗi và sự phụ thuộc giữa module | Khi thay đổi hành vi hoặc thiết kế |
| [code-map.md](code-map.md) | Chỉ mục export, import, test, ID giao diện, CSS và dấu vết thay đổi | Tạo lại bằng lệnh sau khi sửa nguồn |
| [SKILL.md](../.agents/skills/monster-shopee-review/SKILL.md) | Quy trình rà soát toàn dự án có thể gọi lại | Khi muốn thay đổi cách rà soát |

Codex đọc hướng dẫn ở đầu phiên. Khi cần hiểu một tính năng, vẫn phải xem mã thực thi và test tương ứng. Chỉ mục giúp tìm đúng chỗ để đọc. Việc gọi skill không tự động cập nhật các tệp nếu bạn chỉ yêu cầu đánh giá. Dự án không cài tiện ích toàn máy và không thay đổi chính sách cho phép chạy lệnh.

## Ba mẫu yêu cầu

**Tiếp nhận dự án hoặc rà soát sau khi tái cấu trúc**

```text
$monster-shopee-review Đọc toàn bộ mã nguồn dự án, các bài test và cấu hình build.
Chỉ báo cáo luồng chạy, rủi ro, tài liệu lỗi thời và những phần chưa xác minh.
Dẫn tên tệp và hàm. Không chỉnh sửa.
```

**Lưu những thay đổi để phiên sau dùng được**

```text
$monster-shopee-review Rà soát lại dự án. Cập nhật tài liệu kiến trúc, chỉ mục
và những quy ước lâu dài đã xác nhận trong AGENTS.md. Không thay đổi gameplay.
Cho tôi biết đã cập nhật gì, vì sao và kết quả kiểm tra.
```

**Phát triển thường ngày**

```text
Làm mượt tay cầm Great Sword khi Hunter đổi hướng giữa lúc tích lực.
Giữ thời điểm trúng đòn, sát thương và điều khiển A/D.
Đọc luồng từ input đến tư thế tay, sửa và kiểm thử cả hai hướng.
Báo rõ phần nào đã kiểm tra trong trình duyệt.
```

Có thể gọi skill bằng tên bắt đầu với `$` trong ô chat của Codex. Nếu giao diện chưa gợi ý, mở lại đúng thư mục, kiểm tra thư mục ẩn rồi bắt đầu phiên mới. Cũng có thể yêu cầu trực tiếp “Đọc và làm theo .agents/skills/monster-shopee-review/SKILL.md ở chế độ chỉ đọc”.

## Chọn kiểm thử

Chạy một hoặc nhiều tệp bằng Node, chẳng hạn `node --test tests/gait.test.mjs tests/rig-check.test.mjs`. Tất cả tên trong bảng dưới đây tính từ `tests/`.

| Thay đổi | Test ưu tiên | Kiểm tra thêm |
| --- | --- | --- |
| Phím, chuột, menu, HUD, chơi lại | `controls.test.mjs` | Focus, toàn màn hình, chuột qua HUD |
| Bước chân, tư thế, phản lực | `gait.test.mjs`, `rig-check.test.mjs` | Quan sát chuyển chân, độ bám cán và cắt mép |
| Vũ khí, Art, móc, bẫy | `exercise.test.mjs`, `rules.test.mjs` | Hai hướng và độ khớp giữa đòn đánh với hiệu ứng |
| Chọn đòn Wyvern, cắt đuôi, tính điểm | `rules.test.mjs`, `trial.test.mjs`, `fuzz.test.mjs` | Chạy thử Wyvern Arch-Tempered |
| Import, phụ thuộc, đóng gói | `modules.test.mjs`, sau đó `npm run build` | Mở bản offline khi ngắt mạng |

`npm run check` chạy test, kiểm tra kiểu và tạo hai bản build. Lệnh này ghi vào thư mục đầu ra. Để giữ nguyên dự án khi chỉ xem, dùng `npm run context:check`.

## Cập nhật chỉ mục

1. Chạy `npm run context:check` trước khi sửa để xem có thay đổi nào từ trước. Lệnh không ghi tệp. Khi lệch, công cụ báo tệp thêm, đổi hoặc xóa và trả về mã khác 0.
2. Đọc thay đổi và cập nhật hướng dẫn viết tay nếu luồng chơi hoặc quy ước đã đổi. Nếu thêm loại tệp hay thư mục nguồn mới, xem danh sách quét trong [code-map.mjs](../tools/code-map.mjs).
3. Chạy `npm run context:update` rồi `npm run context:check`. Nếu dùng Git, kiểm tra diff và commit tài liệu, chỉ mục cùng mã liên quan.

Công cụ dùng TypeScript đã có trong dự án để đọc cú pháp, không khởi động game. Nó so sánh các tệp nguồn đã chọn, cấu hình, HTML và test. Nó không phát hiện mọi phụ thuộc qua biến dùng chung, không đánh giá ý nghĩa của thay đổi và không tự sửa tài liệu viết tay. Ví dụ, đổi thứ tự `ARMS` có thể ảnh hưởng CSS dù hai tệp không import nhau.

## Tạo thêm hướng dẫn khi dự án lớn hơn

Quy ước áp dụng cho mọi công việc đặt ở `AGENTS.md` gốc. Nếu tách thành nhiều dự án con, có thể đặt thêm `AGENTS.md` ở thư mục con có quy ước riêng. Khi bắt đầu phiên tại thư mục con trong repo Git, Codex đọc hướng dẫn dọc đường từ gốc repo đến thư mục làm việc. Đừng giả định mọi hướng dẫn ở thư mục sâu đều được nạp khi đang mở tại gốc.

Với một việc lặp lại, tạo `.agents/skills/<tên-skill>/SKILL.md`. Ví dụ sau là mẫu cho một skill mới, chưa được cài trong dự án.

```markdown
---
name: review-weapon
description: Kiểm tra vũ khí mới trong Monster Shopee khi người dùng cần rà soát trước khi phát hành.
---

Đối chiếu ARMS, hành động, tạo hình, HUD và menu vòng.
Kiểm tra cả hai hướng, khi cất vũ khí và lúc dùng Weapon Art.
Chạy test vũ khí và ghi rõ phần đồ họa chưa kiểm chứng.
Báo lỗi kèm tên tệp, hàm và bước tái hiện. Không tự sửa khi chỉ được yêu cầu đánh giá.
```

Tài liệu chính thức của OpenAI gồm [hướng dẫn dự án](https://developers.openai.com/codex/guides/agents-md/), [cách viết skill](https://developers.openai.com/codex/skills/) và [quy tắc thực thi lệnh](https://developers.openai.com/codex/rules/).
