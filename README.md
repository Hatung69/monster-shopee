# Monster Shopee

Game săn Wyvern 2D dùng Canvas 2D, dành cho PC với bàn phím và chuột. Dự án có 6 vũ khí, boss [Cindercrest Wyvern](docs/cindercrest-wyvern.md), chuyển động Hunter theo khớp, bộ phận quái vật có thể phá và HUD theo thời gian thực.

**Chơi ngay** bằng cách giải nén gói phát hành và mở `dist-offline/index.html` trong trình duyệt. Bản này đã nhúng mã, CSS và font. Không cần Node.js để chơi bản này.

Chọn **Start Game** hoặc nhấn Enter để vào **Hunter Village**. Hunter đứng trước **Hunt Board**. Nhấn **F** hoặc bấm vào bảng để mở danh sách săn. Dùng **A/D** để đi ngang, giữ **Shift** để chạy. Bấm một công trình ở xa để Hunter tự đi tới đó. Nhấn **Esc** để mở menu làng.

Ở **Campsite**, nhấn **F** để mở Armory. Tại **Training**, nhấn **F** để vào sân tập. Giữ **X** và rê chuột rồi thả để thử vũ khí. Trong Settings (Esc), chọn biểu tượng chùy hoặc cầu lửa trong **Dummy Attack** để tập né từng đòn. Chọn cả hai để quái đánh luân phiên, bỏ cả hai để quái đứng yên. Quái gỗ luôn hướng về cổng Village, phun lửa và đập chùy về phía trước. Toàn thân là điểm yếu, trong đó đầu nhận sát thương cao nhất. Nhấn F ở cổng Village để về trước cổng Training trong làng. Chọn Leave Training trong Settings để về điểm xuất phát gần Hunt Board. Buổi tập không tính vào lịch sử săn và không thay trang bị đã lưu. Shop mua bán vật tư và nguyên liệu. Smithy rèn và nâng cấp vũ khí, giáp từ nguyên liệu trong hòm. Trong Armory, chọn **Armor & Loadouts** để mặc giáp, xem Hunter Rank và Mastery hoặc lưu tối đa ba bộ trang bị. [Hướng dẫn mở rộng nội dung](docs/scaling-guide.md). Co-op Gate chỉ thông báo cổng đang đóng. Rê chuột lên công trình để nhận biết vùng bấm. Khi Hunter đến gần, công trình sáng viền vàng và phím **F** hiện ngay trên biển hiệu của khu vực.

Chọn bản đồ trong **Maps** và thẻ quái vật trong **Hunt Targets**. Bản hiện tại có Verdant Hollow và Cindercrest Wyvern 4 sao. Kiểm tra HP, số sao và vũ khí ở bảng bên phải rồi bấm **Hunt Start** để vào trận.

Nhấn Enter, Space hoặc Esc để bỏ qua cảnh giới thiệu quái vật. Đồng hồ săn bắt đầu khi đấu trường hiện ra hoàn toàn. Nếu bật giảm chuyển động trong hệ điều hành, game bỏ qua các chuyển cảnh menu và vào trận ngay.

Vũ khí mặc định là **Great Sword**. Bấm **Change** để mở **Armory**. Trong **Categories**, chọn **All** để xem cả sáu món hoặc chọn một loại để lọc danh sách. Mỗi loại hiện có một món. Chọn thẻ hoặc dùng A/D để xem Hunter cầm thử vũ khí và xem ba đòn đánh. Viền vàng đánh dấu thẻ đang xem. Bấm **Equip** để trang bị và chuyển dải xanh **Equipped** sang thẻ đó. Sau đó trở lại **Hunter Board** để bắt đầu săn. Rời Armory trước khi bấm **Equip** sẽ giữ nguyên trang bị.

**Esc** đóng bảng và trở lại đúng vị trí trong làng. Nếu vừa dùng **Change**, Esc đưa bạn về bảng săn trước. Trong làng, Esc mở menu **Settings** có **Resume**, **Hunter Book**, **Controls**, **Graphic** và **Title Screen**. Graphic chọn chất lượng hiệu ứng trong phiên, mặc định là Auto.

Sau trận solo chọn **Return to Village** hoặc nhấn **Esc** để về làng. **Hunt again**, R hoặc Enter bắt đầu lượt mới ngay. Muốn bỏ cuộc, nhấn Esc trong trận rồi chọn **End hunt** hoặc nhấn Backspace.

## Bắt đầu phát triển

Xem [vòng đời lượt săn](docs/architecture.md#hồ-sơ-và-vòng-đời-chơi-đơn) và [hướng dẫn mở rộng nội dung](docs/scaling-guide.md). Game tự lưu hồ sơ solo trong trình duyệt sau giao dịch, Equip và khi chốt lượt săn. Xóa dữ liệu trang sẽ xóa cả tiến trình. Nếu trình duyệt chặn lưu, game hiển thị cảnh báo và vẫn chơi được trong phiên.

### Chuẩn bị và rèn vũ khí

1. Hunter mới có 300 G. Mua đồ ở **Shop**, sau đó mở **Campsite → Item Box & Pouch**. Chọn **Pack** để mang thêm hoặc **Store** để trả về hòm. Shop chỉ mua lại đồ trong hòm.
2. Mỗi lần săn được cấp 3 Mega Potion, 2 Flash Pod và 2 Vine Trap. Game dùng phần miễn phí trước. Thua hoặc bỏ cuộc vẫn trừ đồ cá nhân đã dùng. Training dùng vật tư riêng.
3. Thắng Cindercrest Wyvern nhận 600 G và 3 Cinder Scale. Phá cánh trong lượt thắng nhận thêm 1 Cinder Wing. Hòm đầy sẽ mất phần vượt giới hạn.
4. Tại **Smithy**, dùng 400 G và 3 Cinder Scale để rèn **Cinder Fang**. Chọn thẻ mới trong **Armory** rồi nhấn **Equip**. Xem [cấu hình, trang bị và lưu game](docs/scaling-guide.md).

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

## Phát triển với AI / Codex

Mở thư mục chứa [AGENTS.md](AGENTS.md). Dùng quy trình `$monster-shopee-review` trong `.agents/skills/monster-shopee-review/SKILL.md` khi cần rà soát toàn dự án. Tra cứu module, test và thành phần giao diện tại [chỉ mục mã nguồn](docs/code-map.md).

## Nên sửa gì đầu tiên?

Vào [src/content/balance.ts](src/content/balance.ts), đổi `movement.sprint` từ `665` thành `700`. Lưu rồi vào trận và giữ Shift + D để cảm nhận. Đặt lại 665 để quay về nhịp chạy gốc. File này cũng chứa độ hao vũ khí và các mốc tích lực. Máu, tốc độ và ngưỡng phá bộ phận của Boss nằm ở [definition.ts](src/content/monsters/cindercrest-wyvern/definition.ts). Xem [hướng dẫn mở rộng nội dung](docs/scaling-guide.md).

| Mục đích | Lệnh |
| --- | --- |
| Phát triển, tải lại khi sửa | `npm run dev` |
| Chạy web và server co-op tại máy | `npm run dev:coop` |
| Kiểm thử logic, chuyển động, phím và lối chơi | `npm test` |
| Kiểm tra TypeScript và JavaScript | `npm run typecheck` |
| Tạo lại hai bản phát hành | `npm run build` |
| [Kiểm tra dữ liệu game và trang bị](docs/scaling-guide.md) | `npm run content:check` |
| Kiểm tra cân bằng vũ khí, giáp, boss và vật phẩm | `npm run balance:check` |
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
- Node Test Runner chạy bộ kiểm thử. Dùng `package-lock.json` để giữ phiên bản công cụ đồng nhất. [ADLaM Display](src/assets/fonts/OFL-ADLaM-Display.txt) dùng cho chữ tiêu đề và [Google Sans](src/assets/fonts/OFL-Google-Sans.txt) dùng cho chữ giao diện và số liệu. Cả hai font được lưu trong `src/assets/fonts/` và nhúng vào bản offline cùng giấy phép tương ứng.

Xem [Bản đồ mã nguồn và cách mở rộng](docs/architecture.md) khi thêm vũ khí, quái vật hoặc bản đồ.

## Mô phỏng và xem thử sprite

Chạy một trận Wyvern ngay trong Node.js 24, không cần mở trình duyệt. API và ví dụ điều khiển có trong [kiến trúc](docs/architecture.md#chạy-trận-trong-nodejs).

Để thay hình cầu lửa, chạy lệnh import với PNG nền trong suốt và JSON mô tả lưới. Cặp tệp mẫu nằm trong [src/assets/sprite-source](src/assets/sprite-source/).

```sh
npm run assets:import -- src/assets/sprite-source/fire-rain-fireball.png src/assets/sprite-source/fire-rain-fireball.json
```

Mở [chế độ xem trước trên Vite](http://127.0.0.1:5173/?spritePreview=fire-rain-fireball) để xem hoạt ảnh chạy lặp. Dùng cùng ID `fire-rain-fireball` để áp dụng sprite mới cho kỹ năng hiện có. Xem [quy cách sprite](docs/architecture.md#nhập-sprite-sheet) khi dùng sheet do AI tạo.

## Thử nghiệm co-op 1–4 người

Tab **Co-op** chỉ hiển thị thông báo đang phát triển. Để kiểm thử phòng khi phát triển, chạy `npm run dev:coop` và mở địa chỉ Vite in ra với `/?coop=1`. Chọn vũ khí, bấm **Host Co-op** rồi đưa mã phòng cho đồng đội. Họ nhập mã và bấm **Join**. Chủ phòng bấm **Start Hunt** khi cả nhóm đã vào.

Trong trận co-op, Esc đóng menu vòng đang mở và Backspace rời trận. Tải lại tab sẽ vào lại Hunter cũ trong cùng tab nếu phòng còn hoạt động. Bản HTML độc lập hỗ trợ chơi solo.

Vercel phục vụ web và WebSocket trong cùng project. Môi trường triển khai cần một Redis có TCP/TLS và Pub/Sub, chẳng hạn Redis qua Vercel Marketplace. Xem [cấu hình triển khai và kiểm thử co-op](docs/coop.md).

## Phím mặc định

A/D di chuyển và đổi hướng đánh. W nhảy. Space né. Shift cất vũ khí và chạy nhanh. Chuột trái tấn công, chuột phải dùng kỹ năng phụ. R dùng Weapon Art cả trên đất lẫn khi nhảy, với hồi chiêu 5 giây trong trận săn. Ở sân tập, Weapon Art không có hồi chiêu nhưng vẫn cần đủ thể lực và tài nguyên của vũ khí. T mài kiếm hoặc phủ tên. Q uống thuốc, E ném Flash Pod, F dùng móc, G đặt bẫy. Trận săn dùng duy nhất vũ khí đã trang bị. Giữ Tab và rê chuột, thả phím để chọn. Esc tạm dừng trận solo và mở Settings. Chọn Resume để tiếp tục hoặc End Hunt để về làng. A/D chuyển giữa Weapon và Hunting. Controls mở bảng phím riêng, cũng có trên màn hình chờ cạnh Graphic. Khi chuyển tab hoặc mất focus, game nhả phím đang giữ mà không mở menu tạm dừng. F3 bật/tắt Hitbox Debug, F4 bật/tắt Monster AI Debug trong trận. F11 bật hoặc tắt toàn màn hình của trình duyệt.

Với Bow, rê chuột để ngắm tự do. Đường nét đứt biểu thị hướng bay. Tâm ngắm có màu xanh khi đường bay cắt vùng trúng đòn hiện tại của Wyvern và màu vàng khi lệch mục tiêu. A/D di chuyển độc lập với hướng ngắm. Nhấn W để nhảy khi đang kéo cung.

- Giữ chuột trái để kéo cung qua ba cấp. Mỗi cấp có một mẫu tên băng riêng. Gió, bụi và lá cuốn vào đầu tên nhanh dần khi lực tăng. Có thể giữ cấp 3 đến khi nhả chuột.
- Chuột phải bắn Spread Shot gồm năm mũi tên đầu rồng. Vùng sáng hình quạt cho biết độ tỏa quanh đường ngắm chính.
- Nhấn R để bắn Dragon Piercer. Rồng băng cuốn quanh một mũi tên xuyên thẳng. Nhắm dọc thân Wyvern để tạo nhiều nhát cắt. Khi chơi solo, mỗi nhát tạo một nhịp dừng ngắn.

Spread Shot và Charge Blade (đặc biệt đòn SAED nổ dây chuyền và Perfect Block) cùng tích điểm Paralysis. Điểm giảm dần theo thời gian và ngừng tích khi Wyvern nằm gục. Mỗi lần tê liệt đều làm ngưỡng kích hoạt lần sau tăng lên. Biểu tượng tia sét vàng trên đầu Wyvern báo hiệu tê liệt.

Với Hammer, giữ chuột trái để nện ba cú mạnh dần. Giữ chuột phải để hạ đầu búa sát đất phía sau Hunter và tụ lực Golf Swing đến cấp 3. Có thể giữ cấp tối đa tùy ý. Thả để Hunter bật lên theo cú hất búa. Căn cho đầu búa chạm đòn đánh của Wyvern để kích hoạt Hammer Counter và tích choáng mạnh hơn. Nhấn R để lao tới, xoay búa rồi nện xuống. Giữ hướng về phía Wyvern khi bay để lao hết tầm. Mỗi khối đá Meteor Slam trồi lên có thể gây sát thương một lần. Đá ở xa tâm lớn hơn và gây sát thương cao hơn.

Sau mỗi lần bị Stun, Wyvern cần nhiều điểm hơn để bị choáng lần tiếp theo. Đánh lúc quái đang nằm vẫn gây sát thương nhưng không tích choáng.

## Quản lý phiên bản

Nếu dùng Git, chạy `git init` trong thư mục gốc rồi `git add .` và `git commit -m "Import Monster Shopee"`. File `.gitignore` đã loại thư mục thư viện và các bản build. Mỗi khi đổi máy, lấy mã về và chạy lại `npm ci`. Không sao chép thư mục `node_modules` giữa các hệ điều hành.

GitHub Actions chạy `Check game and co-op` với Redis riêng trên pull request và khi cập nhật `main`. Đặt check này thành bắt buộc trong ruleset của `main` để GitHub chặn merge nếu kiểm thử lỗi. Vercel chạy `npm run check` trước khi phát hành bản web. Bài kiểm thử Redis hai gateway chạy trong CI với database thử nghiệm.
