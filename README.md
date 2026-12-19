# Monster Shopee

Game săn Wyvern 2D dùng Canvas 2D, dành cho PC với bàn phím và chuột. Dự án có 6 vũ khí, boss Arch-Tempered, chuyển động Hunter theo khớp, bộ phận quái vật có thể phá và HUD theo thời gian thực.

**Chơi ngay** bằng cách giải nén gói phát hành và mở `dist-offline/index.html` trong trình duyệt. Bản này đã nhúng mã, CSS và font. Không cần Node.js để chơi bản này.

## Bắt đầu phát triển

1. Cài Node.js 24.x kèm npm. Có thể dùng VS Code hoặc IDE bạn quen.
2. Giải nén toàn bộ ZIP. Mở thư mục `monster-shopee` có chứa `package.json`.
3. Mở Terminal tại đây rồi chạy lần lượt các lệnh sau.

```sh
node --version
npm ci
npm run dev
```

Lần đầu cài cần mạng để tải công cụ build. Vite in ra địa chỉ Local, thường là [http://127.0.0.1:5173/](http://127.0.0.1:5173/). Mở đúng địa chỉ đó. Lưu file nguồn để xem thay đổi. Dùng Ctrl + C trong Terminal để dừng.

Trên Windows, nếu PowerShell báo chặn `npm.ps1`, mở Command Prompt tại thư mục dự án hoặc gõ `npm.cmd ci` và `npm.cmd run dev`. Có thể chạy từ thư mục có dấu cách. Nếu cổng đang bận, dùng địa chỉ Vite in ra hoặc chọn cổng bằng `npm run dev -- --port 5180`.

## Phát triển với Codex

Mở thư mục chứa [AGENTS.md](AGENTS.md) trong Codex. Xem [hướng dẫn tiếng Việt và mẫu yêu cầu](docs/codex.md) để rà soát dự án hoặc cập nhật kiến thức cho lần sau. Gõ `$monster-shopee-review` trong khung chat của Codex để gọi quy trình rà soát. [Chỉ mục mã nguồn](docs/code-map.md) tra cứu module, test và thành phần giao diện.

## Nên sửa gì đầu tiên?

Vào [src/content/balance.ts](src/content/balance.ts), đổi `movement.sprint` từ `665` thành `700`. Lưu rồi vào trận và giữ Shift + D để cảm nhận. Đặt lại 665 để quay về nhịp chạy gốc. Cùng file này chứa máu và tốc độ Wyvern Arch-Tempered, ngưỡng phá bộ phận, độ hao vũ khí và các mốc tích lực.

| Mục đích | Lệnh |
| --- | --- |
| Phát triển, tải lại khi sửa | `npm run dev` |
| Chạy web và server co-op tại máy | `npm run dev:coop` |
| Kiểm thử logic, chuyển động, phím và lối chơi | `npm test` |
| Kiểm tra TypeScript và JavaScript | `npm run typecheck` |
| Tạo lại hai bản phát hành | `npm run build` |
| Kiểm thử rồi build | `npm run check` |
| Chạy thử bản web đã build | `npm run preview` |
| Kiểm tra chỉ mục có khớp mã, không ghi tệp | `npm run context:check` |
| Tạo lại chỉ mục sau khi xem thay đổi | `npm run context:update` |
| Định dạng mã nguồn | `npm run format` |

## Ba vị trí có file HTML

| Vị trí | Cách dùng |
| --- | --- |
| `index.html` ở thư mục gốc | Khung giao diện phát triển. Dùng Vite để trình duyệt nạp module TypeScript. |
| `dist/index.html` | Bản web. Đưa cả thư mục `dist/` lên hosting tĩnh, gồm `assets/` và giấy phép font. |
| `dist-offline/index.html` | Bản chơi độc lập, mở được bằng cách nhấp đúp. Có thể gửi riêng file này. |

Chỉnh sửa trong `src/` và file HTML gốc. Các file trong hai thư mục đầu ra sẽ được tạo lại khi build. Lệnh build không đăng game lên mạng. Mọi thay đổi local độc lập với bản đang chạy trực tuyến.

## Công nghệ

- Vite xử lý module, CSS, font và bản build web.
- TypeScript ở các phần có hợp đồng dữ liệu rõ ràng, gồm cấu hình, khởi tạo nhân vật, phép tính, quy tắc hitbox và lựa chọn đòn của Wyvern. Các phần JavaScript hiện có đã tách theo chức năng, có kiểm tra kiểu ở chế độ chuyển tiếp.
- Canvas 2D vẽ nền, Hunter, vũ khí, quái và hiệu ứng bằng mã. Không cần máy chủ dữ liệu, công cụ 3D hay tải tài nguyên ngoài khi chơi.
- Node Test Runner chạy bộ kiểm thử. Dùng `package-lock.json` để giữ phiên bản công cụ đồng nhất. [Cherry Bomb One](src/assets/fonts/OFL.txt) dùng cho chữ tiêu đề và [Google Sans](src/assets/fonts/OFL-Google-Sans.txt) dùng cho chữ giao diện và số liệu. Cả hai font được lưu trong `src/assets/fonts/` và nhúng vào bản offline cùng giấy phép tương ứng.

Xem [Bản đồ mã nguồn và cách mở rộng](docs/architecture.md) khi thêm vũ khí, quái vật hoặc bản đồ.

## Mô phỏng và xem thử sprite

Chạy một trận Wyvern ngay trong Node.js 24, không cần mở trình duyệt. API và ví dụ điều khiển có trong [kiến trúc](docs/architecture.md#chạy-trận-trong-nodejs).

Để thay hình cầu lửa, chạy lệnh import với PNG nền trong suốt và JSON mô tả lưới. Cặp tệp mẫu nằm trong [src/assets/sprite-source](src/assets/sprite-source/).

```sh
npm run assets:import -- src/assets/sprite-source/fire-rain-fireball.png src/assets/sprite-source/fire-rain-fireball.json
```

Mở [chế độ xem trước trên Vite](http://127.0.0.1:5173/?spritePreview=fire-rain-fireball) để xem hoạt ảnh chạy lặp. Dùng cùng ID `fire-rain-fireball` để áp dụng sprite mới cho kỹ năng hiện có. Xem [quy cách sprite](docs/architecture.md#nhập-sprite-sheet) khi dùng sheet do AI tạo.

## Co-op 1–4 người

Chạy `npm run dev:coop` và mở địa chỉ Vite in ra. Chọn vũ khí, bấm **Host Co-op** rồi đưa mã phòng cho đồng đội. Họ nhập mã và bấm **Join**. Chủ phòng bấm **Start Hunt** khi cả nhóm đã vào. Có thể thử nhanh bằng bốn tab hoặc cửa sổ trên cùng máy.

Trong trận co-op, Esc đóng menu vòng đang mở và Backspace rời trận. Tải lại tab sẽ vào lại Hunter cũ trong cùng tab nếu phòng còn hoạt động. Bản HTML độc lập hỗ trợ chơi solo.

Vercel phục vụ web và WebSocket trong cùng project. Môi trường triển khai cần một Redis có TCP/TLS và Pub/Sub, chẳng hạn Redis qua Vercel Marketplace. Xem [cấu hình triển khai và kiểm thử co-op](docs/coop.md).

## Phím mặc định

A/D di chuyển và đổi hướng đánh. W nhảy. Space né. Shift cất vũ khí và chạy nhanh. Chuột trái tấn công, chuột phải dùng kỹ năng phụ. R dùng Weapon Art. T mài kiếm hoặc phủ tên. Q uống thuốc, E ném Flash Pod, F dùng móc, G đặt bẫy. Giữ X hoặc Tab và rê chuột, thả phím để chọn. Esc tạm dừng khi chơi solo. Khi chuyển tab hoặc mất focus, game nhả phím đang giữ mà không mở menu tạm dừng. F11 bật hoặc tắt toàn màn hình của trình duyệt.

## Quản lý phiên bản

Nếu dùng Git, chạy `git init` trong thư mục gốc rồi `git add .` và `git commit -m "Import Monster Shopee"`. File `.gitignore` đã loại thư mục thư viện và các bản build. Mỗi khi đổi máy, lấy mã về và chạy lại `npm ci`. Không sao chép thư mục `node_modules` giữa các hệ điều hành.

GitHub Actions chạy `Check game and co-op` với Redis riêng trên pull request và khi cập nhật `main`. Đặt check này thành bắt buộc trong ruleset của `main` để GitHub chặn merge nếu kiểm thử lỗi. Vercel chạy `npm run check` trước khi phát hành bản web. Bài kiểm thử Redis hai gateway chạy trong CI với database thử nghiệm.

