# Bản đồ mã nguồn

## Từ màn hình đầu đến lúc kết thúc trận

1. `src/main.ts` dựng hướng dẫn, tạo các lớp đồ họa dùng lại, gắn sự kiện rồi khởi động vòng lặp.
2. `src/input/bindings.js` nhận bàn phím và chuột. `commands.js` và `buffer.js` xử lý ưu tiên hướng và lưu lệnh trong các khung hình hitstop.
3. `src/game/hunt.js` tạo lượt săn bằng các hàm trong `actors.ts`. Mỗi trận có `session`, `controls` và `feedback` riêng từ `state.js`. `encounter.js` nối lượt săn với HUD, menu và camera qua `viewport`.
4. `src/game/loop.js` quản lý nhịp khung hình trên trình duyệt. `simulation.js` chạy luật trận và cập nhật vị trí, tư thế, bộ đếm hiệu ứng. `browser-step.js` dùng kết quả bước mô phỏng để đồng bộ menu vòng, camera và màn hình kết quả.
5. `src/scenes/title.js` và `battle.js` phối các lớp vẽ. `src/core/canvas.js` quản lý ngữ cảnh Canvas và các lớp được vẽ sẵn. Mỗi lần gọi `save()` phải có `end()` tương ứng.
6. `src/game/finish.js` chuyển trạng thái sau đòn kết liễu. `src/ui/results.js` hiển thị kết quả.

## Chạy trận trong Node.js

`src/game/match.js` cung cấp `createMatch({ seed, weapon })` cho một Hunter và một Wyvern. `seed` là số nguyên 32 bit không dấu. `weapon` là chỉ số trong `ARMS`. Mỗi lần gọi `step()` chạy một bước 1/60 giây, với quy tắc hitstop, pause và menu vòng như trong game.

```js
import { createMatch } from './src/game/match.js';

const match = createMatch({ seed: 42, weapon: 4 });
match.press('d');
for (let i = 0; i < 37; i++) match.step();
match.release('d');
console.log(match.snapshot());
```

`press()` và `release()` dùng lệnh giống điều khiển trên trình duyệt, với `primary` và `secondary` cho hai nút chuột. Sau khi giữ `x` hoặc `tab` đủ lâu, gọi `selectWheelSlot(index)` và thả phím để chọn. `setPaused(true)` xóa lệnh đang giữ và dừng mô phỏng. `restart()` khởi động lại với seed và vũ khí ban đầu. `snapshot()` trả dữ liệu đọc được bằng JSON, gồm vị trí, HP, hành động, tình trạng các bộ phận và thống kê sát thương.

Các trận Node dùng cùng seed và chuỗi input theo bước để chạy lại. API chạy đồng bộ và có thể xen kẽ nhiều trận trong cùng một tiến trình. Trình duyệt solo dùng bước thời gian theo khung hình. `src/game/party-match.js` dùng chung luật trận để một máy chủ mô phỏng tối đa bốn Hunter. [Luồng co-op và triển khai](coop.md).

## Nhập sprite sheet

1. Tạo hoặc nhận PNG RGBA có lưới đều, các ô bằng nhau và nền alpha trong suốt. Giữ vật thể cùng vị trí neo giữa các khung. Với cầu lửa, đầu lửa hướng sang phải để game xoay theo quỹ đạo.
2. Khai báo `schemaVersion` (hiện là `1`), `id`, `frameWidth`, `frameHeight`, `columns`, `pivot` và `durationsMs` như tệp mẫu. Công cụ dùng Zod để kiểm tra schema và coi recipe cũ thiếu `schemaVersion` là bản 1. `pivot` tính theo pixel trong ô từ góc trên trái. `scale` mặc định là `1`. Các khung được đọc từ trái sang phải, trên xuống dưới. Số phần tử của `durationsMs` là số ô dùng, cho phép bỏ trống các ô cuối cùng.
3. Chạy `npm run assets:import -- <sheet.png> <recipe.json>`. Công cụ kiểm tra kích thước, lưới, thời lượng, điểm neo và alpha của từng khung. Sau đó công cụ tách khung, ghi lại thành atlas và metadata trong `src/assets/sprites/<id>.sprite.js`. Dữ liệu atlas được nhúng vào build, nên bản HTML offline dùng cùng sprite.
4. Dùng `/?spritePreview=<id>` trên Vite để kiểm tra nhịp, đường viền và điểm neo. Vite đăng ký các ID đã import khi tải game. Đòn Fire Rain đã gọi ID `fire-rain-fireball` ở lớp hiển thị, nên import lại cùng ID là đủ để đổi hình. Đòn đánh, quỹ đạo, hitbox và sát thương vẫn do mô phỏng quyết định. Với kỹ năng mới, lớp hiển thị cần gọi ID tương ứng.

Mẫu `fire-rain-fireball.png` gồm bốn khung vẽ lại từ hiệu ứng Canvas của dự án. Giữ PNG và recipe đã dùng để một agent khác có thể nhập và kiểm tra lại.

## Sửa đúng nơi

| Việc muốn làm | Điểm bắt đầu |
| --- | --- |
| Cân bằng HP, sát thương từng vùng, tốc độ và thời gian | `src/content/balance.ts` |
| Tên, mô tả đòn, hồi Weapon Art, độ hao sắc, thông số combo | `src/content/weapons.ts` |
| Lưỡi kiếm, cán, khiên, cung, bao kiếm, phụ kiện | `src/weapons/model.js` |
| Quầng sáng, tia sét, lửa, dây cung và hình thu nhỏ | `src/weapons/glow.js` |
| Giáp và các lớp vẽ Hunter | `src/hunter/armor.js`, `draw.js` |
| Nhịp chân, dáng tay, vung kiếm, trúng đòn và lăn né | `src/hunter/motion.js`, `controller.js`, `sprint.js` |
| Hành động, vật phẩm, móc và cưỡi quái | `src/hunter/actions.js`, `equipment.js` |
| Xử lý vũ khí, cung, trạng thái và sát thương | `src/combat/weapons.js`, `bow.js`, `status.js`, `damage.js` |
| Chọn vùng trúng đòn và tính sát thương | `src/combat/rules.ts`, `zones.js` |
| Lựa đòn và hành vi Wyvern | `src/wyvern/patterns.ts`, `brain.js`, `controller.js` |
| Tư thế, khớp, cánh, hàm, đuôi và lớp vẽ Wyvern | `src/wyvern/skeleton.js`, `draw.js` |
| Rừng, thác nước, cỏ, bẫy môi trường | `src/world/` |
| Hitstop, rung màn hình, hạt, cảnh báo, vệt kiếm | `src/effects/` |
| Bảng chọn, HUD, radar, vật phẩm, menu kết quả | `index.html`, `src/ui/` và `src/styles/` |

## Thêm nội dung

### Vũ khí

Sáu vị trí hiện đi theo thứ tự Great Sword, Long Sword, Dual Blades, Hammer, Bow, Sword & Shield. Thứ tự này còn được dùng trong logic theo chỉ số, hình minh họa, CSS và menu vòng. Trước khi muốn thêm nhiều vũ khí, hãy chuyển dần các nhánh theo số sang tra cứu `WeaponId` và tạo các ô chọn từ danh sách `ARMS`. Khi thêm một vũ khí mới, cần làm cả phần thông số, hành động, tư thế tay, hình vũ khí, vị trí trong menu và kiểm thử hai hướng. Chỉ thêm tên vào danh sách sẽ chưa đủ.

Muốn đổi ngoại hình của một vũ khí hiện tại, sửa hàm tương ứng trong `model.js`. Hướng dọc lưỡi là trục +X, gốc là vị trí gắn ở cán. Kiểm tra kích thước lớp `foundry` trong `glow.js` để tránh cắt mép quầng sáng. Thử lúc chọn, đứng, chạy, kéo cung hoặc cất kiếm, tấn công và giữ X.

### Boss và đấu trường

Để thêm đòn mới cho Wyvern hiện tại, khai báo thời lượng, chi phí và các mốc dùng chung ở `patterns.ts`. Dùng các mốc đó cho chuyển động khớp, thời điểm gây sát thương và dấu hiệu cảnh báo. Viết test cho đòn mới khi cánh hoặc đuôi đã mất.

Game hiện có một encounter `verdant-hollow`. `src/content/encounters.ts` chọn đấu trường, boss, điểm xuất hiện, giới hạn di chuyển và camera theo ID. Trình duyệt và Node khởi tạo qua `resetHunt`. Co-op lưu ID trong snapshot và checkpoint. `src/game/arena.js` khởi tạo lớp nền cho đấu trường đang dùng. Máu, sức bền và tốc độ Wyvern nằm trong `encounter` ở `content/balance.ts`. Khi thêm loài boss thứ hai, thêm dữ liệu khởi tạo, AI, bộ xương, hình vẽ và vùng va chạm theo loài, rồi dùng chung quy tắc chọn mục tiêu, sát thương và kết quả.

## Quy trình kiểm tra

- Chạy `npm test` khi thay luật hoặc animation. Các bài kiểm thử tích hợp mô phỏng DOM và Canvas, kiểm tra tọa độ, trạng thái và kết quả trận. Chúng không đánh giá chất lượng hình ảnh hay FPS thật.
- Chạy `npm run typecheck` cho TypeScript strict và lượt kiểm tra JavaScript với `tsconfig.browser.json`. Khi chuyển một module JS sang TS, cập nhật các import có đuôi file trong cả mã nguồn lẫn kiểm thử.
- Chạy `npm run check` trước khi chia sẻ. Trong trình duyệt, thử chọn vũ khí, bấm Hunt Start, đổi hướng khi đánh, né, dùng vật phẩm, mở hai menu vòng, tạm dừng và chơi lại.
- Bản web được Vite đóng gói. `tools/offline.mjs` nhúng CSS, font và JavaScript vào HTML, đồng thời giữ giấy phép font. Bộ đóng gói sẽ báo lỗi nếu phát sinh nhiều file JS, tải động hoặc tài nguyên rời. Khi bổ sung ảnh hay bản đồ lớn, quyết định rõ tài nguyên nào cần đưa vào bản offline và mở rộng bộ đóng gói cùng kiểm thử tương ứng.


## Những ràng buộc dễ bỏ sót khi sửa game

Các đường dẫn trong phần này tính từ `src/`, trừ khi có ghi khác.

### Đồng hồ và vòng đời của một trận

- `game/state.js` giữ bốn nhóm dữ liệu dùng chung. `session` chứa lượt săn, `controls` chứa ý định của người chơi, `feedback` giữ hiệu ứng và `viewport` giữ bộ đệm hình cùng camera. `session.weapon` là lựa chọn ở màn hình đầu. Trong trận, dùng `session.player.weapon` vì đổi bằng X có thể khiến hai giá trị khác nhau.
- `game/hunt.js` tạo lại Hunter, Wyvern, thống kê và các đối tượng như bẫy, đạn và bộ phận rơi. Khi thêm trạng thái, thử chơi lại sau cả thắng và thua. `session.time` dùng cho hoạt ảnh, `session.elapsed` đo thời gian săn. Pause là cờ riêng. Các màn hình theo thứ tự `title → play → ending → result`.
- `game/loop.js` đổi mili giây sang giây, giới hạn bước đơn ở 0,05 giây và có thể chia khung chậm thành nhiều bước. `game/simulation.js` xử lý menu vòng trước khi kiểm tra hitstop. Khi hết hitstop, đồng hồ chịu ảnh hưởng của menu và chuyển động chậm, rồi mới đến Hunter, Wyvern nếu trận chưa kết thúc, hoạt ảnh và hiệu ứng. Camera dùng delta trả về từ bước mô phỏng trên trình duyệt. Tránh đưa đếm hồi chiêu vào hàm vẽ.
- `game/finish.js` chặn kết thúc lặp. Chờ pha `ending` xong mới dựng tổng kết bằng `ui/results.js`. Tỷ lệ sát thương được làm tròn có phân bổ phần dư.

### Bàn phím và chuột

| Tình huống | Hành vi cần bảo toàn | Mã liên quan |
| --- | --- | --- |
| Giữ chuột trái, nhấn A/D | Hướng mới nhất điều khiển hình, chuyển động và đòn đánh. Có bộ đệm thao tác trong hitstop. | `input/commands.js`, `input/buffer.js`, `hunter/controller.js` |
| Kéo cung | W nhắm cánh, S nhắm đuôi. T phủ lại tên. Mũi tên và tâm ngắm dùng chung mục tiêu. | `combat/bow.js`, `hunter/equipment.js`, `world/objects.js` |
| Bám Wyvern bằng F | Khi cưỡi, chuột trái đánh, chuột phải húc tường theo hướng, Space nhảy xuống. | `hunter/equipment.js`, `wyvern/controller.js` |
| Giữ Tab hoặc X | Nhấn nhanh không mở. Rê chuột rồi thả để chọn, đưa về tâm để hủy. Esc ưu tiên đóng vòng ở cả hai chế độ. | `input/bindings.js`, `ui/wheel.js` |
| Tạm dừng, mất focus, chơi lại | Esc tạm dừng trận solo. Khi mất focus hoặc chuyển tab, game chỉ xóa phím giữ và lệnh chờ. Backspace rời trận co-op. R trong trận kích hoạt Art, R ở kết quả chơi lại. F11 là phím toàn màn hình của trình duyệt. | `input/bindings.js`, `ui/menus.js`, `input/buffer.js`, `ui/panels.js` |

Khi thay phím, xem cả hướng dẫn trong HTML gốc, nhãn HUD, nội dung trong `content/weapons.ts` và kiểm thử điều khiển. Các nút ở màn hình đầu, menu tạm dừng và tổng kết nhận click. Các chỉ báo chiến đấu để chuột đi qua tới Canvas.

### Sáu vũ khí và động tác

| Vị trí | ID | Hàm vẽ chính | Nhánh cần xem |
| --- | --- | --- | --- |
| 0 | `great` | `greatCrystal` | Tích lực, quá ngưỡng và tackle |
| 1 | `long` | `emberKatana` | Spirit, counter và điều kiện dùng Art |
| 2 | `dual` | `roseTalon` | Hai tay, Demon Mode và độc |
| 3 | `hammer` | `violetMaul` | Tích choáng, đòn xoay và đáp đất |
| 4 | `bow` | `frostBow` | Dây cung, đạn xuyên nhiều vùng và lớp phủ |
| 5 | `shield` | `azureSword` | Khiên tay phụ, đỡ đúng nhịp và phản công |

- Chỉ số trong `ARMS` khớp sáu vị trí đầu của `foundry` trong `weapons/glow.js`. Vị trí 6–9 đang dành cho khiên, bao kiếm, ống tên và mũi tên. Đừng dùng vị trí 6 cho vũ khí mới khi chưa tách phụ kiện. Kiểm tra `illustrate`, các nút HTML, ô menu vòng, `styles/weapons.css`, `styles/wheel.css` và các vòng lặp test giả định sáu ô.
- `swings` mô tả số lần chạm, thời điểm chạm đầu tính theo tỷ lệ thời lượng, sát thương và tầm. `combat/weapons.js` xử lý các đòn theo bảng, nhưng chém thường của Great Sword và Long Sword còn nằm ở `hunter/controller.js`. `hunter/actions.js` đặt lại bộ đếm qua `act`. Độ sắc theo từng vũ khí nằm ở `sharps`, còn hồi Art là một giá trị `artCD` trên Hunter.
- `hunter/motion.js` lấy quãng đường di chuyển thực để đặt chân, nhả điểm tiếp xúc khi đổi hướng và trộn tư thế cũ với mới. `core/math.ts` cung cấp `hinge` cho khớp hai đoạn. `hunter/draw.js` dùng chung tư thế đã tính cho thân, trang bị và dư ảnh. Kiểm tra cả hai hướng, chân chống trượt, chuyển từ chạy sang đứng, nhảy, lăn và đổi vũ khí.

### Sát thương và cơ thể Wyvern

- `wyvern/skeleton.js` tạo khớp ở hệ tọa độ cục bộ hướng trái. `combat/zones.js` dùng `localPoint` chuyển sang tọa độ thế giới cùng chiều với hình vẽ. `combat/rules.ts` chọn vùng theo hướng, khoảng cách, khả năng với tới cánh. Cung dùng đường bay trong `combat/bow.js`.
- `combat/status.js` tính hiệu ứng, hao sắc và vết thương. `combat/damage.js` áp dụng sát thương có giới hạn theo HP còn lại rồi cập nhật `session.stats`. Hitstop và lực rung của đòn đánh dùng lượng HP thực mất; điểm va chạm nằm về phía đòn đến trên vùng đã chọn. Độc trong `wyvern/controller.js` là đường trừ HP riêng, ghi vào thân và giữ ít nhất 1 HP. Kiểm tra tổng thống kê bằng HP tối đa trừ HP hiện tại.
- Đầu vỡ kéo dài đòn lửa, cánh vỡ chặn chọn dive, đuôi mất chặn chọn quét đuôi mới. Vẫn kiểm tra tầm quét nếu đang giữa đòn. `combat/damage.js` chụp lại khớp để tách hai sừng và một vảy má, cánh gần người xem hoặc phần đuôi sau khớp số 3. Rig cập nhật ngay sau khi vỡ, nên vùng trúng đòn cánh chỉ còn trên cánh rách. `effects/feedback.js` cập nhật bộ phận rơi theo bước mô phỏng và `wyvern/draw.js` vẽ chúng trong cảnh chiến đấu.
- Khi thêm đòn, đối chiếu `wyvern/patterns.ts`, `brain.js`, `controller.js`, `skeleton.js` với `effects/warnings.js`. Mưa lửa khóa các điểm rơi trước lúc phun. Đòn bị ngắt trong lúc lấy đà sẽ xóa các điểm chờ. Cầu lửa đã phun tiếp tục bay và kiểm tra trúng đòn theo đồng hồ mô phỏng. Bẫy môi trường có logic riêng trong `world/hazards.js`.

### Ghép hình và HUD

`core/canvas.js` dùng biến ngữ cảnh `c` có thể đổi khi vẽ lớp tạm. Dùng `layer` cho hình tĩnh và cặp `save` / `end` cho phép biến đổi. `path` lưu hình theo chuỗi đường dẫn, nên tránh tạo chuỗi mới liên tục cho từng khung. `world/forest.js` dựng lớp nền, `world/atmosphere.js` cập nhật thời tiết. `scenes/battle.js` vẽ cảnh báo ở cả trước và sau quái, sau đó vẽ Hunter, hiệu ứng và thông báo.

`core/viewport.js` xử lý DPR, kích thước logic, camera và biến CSS `--u`. HUD có nhịp cập nhật riêng ở `scenes/battle.js`. `ui/hud.js`, `ui/radar.js` và `ui/supplies.js` dùng cả Canvas và DOM. HUD Hunter và HUD Wyvern dùng chung chiều rộng tham chiếu. Đồng hồ nằm bên phải thanh máu Hunter. CSS toàn cục phụ thuộc vào thứ tự import trong `styles/main.css`. Khi chỉnh bố cục, kiểm tra menu, HUD, hai vòng chọn và màn hình kết quả ở nhiều kích thước cửa sổ máy tính.
