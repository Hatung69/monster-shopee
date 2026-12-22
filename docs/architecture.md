# Bản đồ mã nguồn

Tài liệu này mô tả mã đang chạy. Xem [hướng dẫn mở rộng nội dung](scaling-guide.md) để thêm Monster, Map, Vũ khí biến thể, Giáp, Item và Quest.

## Từ màn hình đầu đến lúc kết thúc trận

1. `src/main.ts` dựng hướng dẫn, tạo các lớp đồ họa dùng lại, gắn sự kiện rồi khởi động vòng lặp.
2. `src/input/bindings.js` nhận bàn phím và chuột. `commands.js` và `buffer.js` xử lý ưu tiên hướng và lưu lệnh trong các khung hình hitstop.
3. `src/game/hunt.js` tạo Hunter qua `actors.ts` và boss qua model đã đăng ký. Mỗi trận có `session`, `controls` và `feedback` riêng từ `state.js`. `encounter.js` nối lượt săn với HUD, menu và camera qua `viewport`.
4. `src/game/loop.js` quản lý nhịp khung hình trên trình duyệt. `simulation.js` chạy luật trận và cập nhật vị trí, tư thế, bộ đếm hiệu ứng. `browser-step.js` dùng kết quả bước mô phỏng để đồng bộ menu vòng, camera và màn hình kết quả.
5. `src/scenes/title.js`, `village.js` và `battle.js` phối các lớp vẽ. `src/core/canvas.js` quản lý ngữ cảnh Canvas và các lớp được vẽ sẵn. Mỗi lần gọi `save()` phải có `end()` tương ứng.
6. `src/game/finish.js` chuyển trạng thái sau đòn kết liễu. `src/ui/results.js` hiển thị kết quả.

## Màn hình đầu và chuẩn bị săn

**Start Game** và Enter từ home cùng đi qua [ui/village.js](../src/ui/village.js). Sau khi tranh đã giải mã, `arrive` đặt `session.mode` và `viewport.titlePage` thành `village`. Trang `board`, `armory` và `coop` dùng lại khung chuẩn bị trong mode này. `preparing(page)` kiểm tra trang, pause và hai cờ chuyển cảnh. Đóng bảng giữ vị trí, hướng và camera. Change → Armory → Back trở lại đúng lựa chọn và vị trí cuộn trên bảng.

[content/village.ts](../src/content/village.ts) giữ mặt đường phẳng 2D nâng cao, vị trí sáu công trình và vùng tương tác theo trục X. [model.ts](../src/village/model.ts) và [camera.ts](../src/village/camera.ts) tính bước di chuyển ngang (kèm tự đi tới trạm khi click), trạm gần, camera và phép đổi tọa độ. [game/village.js](../src/game/village.js) quản lý avatar cất vũ khí. `tickBrowser` tách nhánh làng trước mô phỏng trận. [scenes/village.js](../src/scenes/village.js) vẽ núi, mây, cây, nhà xa, đường lát đá nâng cao kiểu Verdant Hollow, sáu công trình, đạo cụ kể chuyện, hiệu ứng và Hunter theo lớp; nền làng giữ làm nền mờ phía sau khi mở bảng chuẩn bị. [world/village.js](../src/world/village.js) ghép khung nhà, đạo cụ phố, bộ phận động và biển của từng trạm. [life.js](../src/world/village/life.js) và [pets.js](../src/world/village/pets.js) vẽ NPC có chân IK khớp trang phục, lời thoại theo khoảng cách/kết quả trận và mô hình động 2D cho chó, mèo, gà. [art.js](../src/world/village/art.js) giải mã 14 ảnh WebP nội tuyến, lát nền không cắt dọc và lưu viền sáng theo hình công trình. Trang làng có giới hạn độ phân giải Canvas riêng trong [viewport.js](../src/core/viewport.js). Dữ liệu làng chỉ có trong trình duyệt.

`src/ui/menus.js` nối phím và nút. `src/ui/hunter-board.js` nhóm `encounterIds` theo map và hiển thị HP, số sao từ hồ sơ boss. Đổi map chọn cặp đầu tiên của map đó. Chọn boss đổi `session.encounterId`. `src/scenes/title.js` ghép nền và model của cặp đang chọn mỗi khung hình. `src/ui/navigation.js` quản lý các tab và đường quay lại bảng. Hunt Start tạo kế hoạch săn trước khi chạy intro. `startPrepared()` nhận đúng kế hoạch đó khi chuyển cảnh. Tab Co-op hiện thông báo đang phát triển.

`src/content/armory.ts` tạo danh sách thẻ từ `ARMS` và nhóm theo `WeaponId`. Thứ tự Categories độc lập với thứ tự chiến đấu. `src/ui/loadout.js` giữ thẻ xem thử và lọc theo quyền sở hữu trong hồ sơ. Mỗi lần mở Armory, người chơi xem lại thẻ đã trang bị (mặc định Great Sword). Lọc loại, chọn thẻ và dùng A/D cập nhật phần xem thử, trong đó `viewport.previewWeapon` là vị trí của loại vũ khí trong `ARMS`. Nút Equip cập nhật mã món theo loại trong `solo.profile`, đồng bộ vị trí vào `session.weapon` và giữ nguyên tab. Hunter Board hiển thị thẻ đã trang bị. HUD và vòng chọn X trong Training đọc `weaponCard()` theo mã món đã mang vào trận. Khi không có mã món, mô phỏng dùng thẻ gốc của loại đó. `src/ui/armory-art.js` vẽ biểu tượng loại và huy hiệu trang trí riêng.

Training mở trực tiếp từ cổng làng qua `startTraining()`. Sân tập chỉ dùng ở máy người chơi, không đăng ký vào danh sách nhiệm vụ và không tạo lượt săn. `session.training` điều khiển vòng chọn X và nhịp tấn công trong `game/training.js`. Quái gỗ dùng chung `session.rig` cho vị trí miệng phun lửa và các đốt đuôi có thể đánh trúng. Quái luôn nhìn về trái, kể cả khi Hunter đi ra sau đuôi. Chỉ trong sân tập, mọi vùng đều là điểm yếu và số nhát Dual Blades dọc lưng lấy từ `drill.spineHits`. Hai nút Club và Fireball bật độc lập, chọn cả hai sẽ luân phiên theo `drill.cycle`. Tắt Fireball xóa quả cầu đang bay. Vòng báo và vùng sát thương chùy dùng chung `drill.clubImpact` và `drill.clubRadius`. Các hiệu ứng tiếp đất trong `bosses/dummy-impact.js` dùng tuổi do mô phỏng cập nhật. F tại cổng Village truyền mã trạm training cho luồng về làng để đặt Hunter và camera tại cổng. Leave Training dùng điểm xuất phát mặc định. Trận solo và co-op giữ vũ khí đã chọn kể cả khi nhận lệnh chọn ô trực tiếp.

Trang `home` dùng `src/world/overlook.js` để dựng cảnh Hunter cầm Great Sword nhìn xuống làng. Cảnh dùng lại các công trình trong làng, lưu lớp đồi và mỏm đá, chạy theo `session.time - viewport.titleSince` và giảm chuyển động khi bật `prefers-reduced-motion`. Start Game vào làng, Graphic mở tùy chọn đồ họa. Controls dùng dialog riêng, mở từ màn hình chờ hoặc menu Settings trong làng và khi tạm dừng trận solo. Trong menu này, Graphic mở tùy chọn đồ họa. Hunter Book mở từ Settings hoặc bằng Esc ở màn hình chờ. Esc trong trận solo mở Settings với End Hunt thay cho Title Screen. Đóng Hunter Book trở về Settings và giữ trận tạm dừng. A/D chỉ chuyển giữa Weapon và Hunting. Các khung xem trước trong Armory và Hunter Board vẫn dùng lớp rừng từ `src/world/arenas/verdant/forest-title.js` và theo lựa chọn của người chơi.

`src/ui/village.js` chuyển cảnh vào làng, về từ trận và ra màn hình đầu. `src/ui/menu-motion.js` xử lý chuyển tab. Khi đổi tab, khung vàng và nội dung di chuyển theo hướng chọn. Trang cũ tạm thời ở trạng thái `inert`. Thao tác mới hủy hiệu ứng và dọn các lớp tạm của lần chuyển trước.

`src/scenes/title.js` dùng lại lửa của Wyvern cho nút Hunt Start. Khi bắt đầu săn solo từ Hunter Board, `src/ui/hunt-intro.js` giới thiệu cặp boss và map đã chọn rồi mở màn vào đấu trường. Trong lúc `viewport.huntIntro` bật, `tickBrowser` chỉ căn camera sau khi tạo trận, chưa chạy mô phỏng. Enter, Space hoặc Esc bỏ qua cảnh này. Chơi lại vào trận ngay. Các chuyển cảnh và lửa trên nút được tắt khi bật `prefers-reduced-motion`.

`viewport.quality` mặc định `auto` cho phép vòng lặp tự điều chỉnh hiệu ứng và hoãn đổi kích thước Canvas qua lúc hitstop. Graphic có thể cố định `full` hoặc `reduced`, lưu trong `localStorage` qua `game/settings.ts` và hiển thị mức đang chạy trong hộp thoại Graphic.

### Hồ sơ và vòng đời chơi đơn

- [profile.ts](../src/game/profile.ts) tạo hồ sơ mặc định. Khi khởi động, trình duyệt nạp [bản lưu solo](../src/game/save.ts) qua `SaveProvider` trước khi gắn menu. Hồ sơ giữ mã vũ khí sở hữu, loại chính, món đã chọn cho từng loại, tiền, hòm, túi, giáp, bộ trang bị, mastery và số lượt thắng/thua/bỏ cuộc.
- `game/gear.ts` kiểm tra giáp, bộ trang bị và tính cấp; `ui/gear.js` và `ui/trade.js` dùng các thành phần giao diện chung (`ui/components.js`, `styles/common/ui-foundation.css`). Riêng quầy Shop dùng hộp thoại 2 tab `BUY`/`SELL` trong `ui/shop.js` (`styles/shop.css`, icon SVG nội tuyến `ui/item-icons.js`) với bộ lọc loại, chọn số lượng nguyên tử qua `solo.transact`, tự nạp vào `pouch` trước rồi dư sang `box` khi mua và bán vật phẩm/Monster Material từ `box`. Chỉ `solo.settle` ghi điểm Mastery cho nhiệm vụ thắng. Hunter Rank tính từ `clears`.
- [prepareHunt](../src/game/profile.ts) kiểm tra cặp map và boss, quyền sở hữu, loại vũ khí và chốt bản sao bất biến của mã món theo thứ tự `ARMS` cùng vật tư được cấp và túi vật phẩm động (`fieldPouch`). Training luôn bỏ qua phần cá nhân. [encounter.js](../src/game/encounter.js) khởi tạo trận, gắn `session.soloRun` và nối với HUD. [hunt.js](../src/game/hunt.js) và [actors.ts](../src/game/actors.ts) chỉ nhận dữ liệu cần cho trận.
- [solo.ts](../src/game/solo.ts) cấp mã lượt tăng dần trong phiên. [finish.js](../src/game/finish.js) xác định thắng/thua và gọi `solo.settle` ngay khi bước vào pha `ending` (trước khi chạy cinematic) để bảo đảm không mất kết quả. `settle` chỉ nhận đúng lượt đang hoạt động một lần; `lastResult` là bản sao độc lập kèm `diagnostics`. Khi chốt lượt, [inventory.ts](../src/game/inventory.ts) trừ đồ cá nhân (cả `provisions` và `packed`) đã tiêu và cấp thưởng cho nhiệm vụ thắng, rồi lưu hồ sơ.
- [field-items.js](../src/hunter/field-items.js) cung cấp **Item Effect Registry** (`registerItemEffect`, `hasItemEffect`, `getItemEffect`) xử lý `heal`, `snare` (Vine/Shock Trap), `buff` (hỗ trợ nhóm cộng dồn và `stamina`), `debuff`, `cleanse`, `explode` và `tranq` (bắt sống Capture khi boss ≤ 25% HP, đang dính bẫy và đạt 2 điểm Tranq) kèm hồi chiêu riêng theo item và vòng chọn động trên `ui/wheel.js`.
- [diagnostics.ts](../src/game/diagnostics.ts) ghi nhận DPS, số hit, tỉ lệ chí mạng, sát thương lớn nhất và phân tách sát thương theo bộ phận / nhóm (`physical`, `element`, `status`, `item`) cho cả sân tập Training lẫn tổng kết trận. [debug-overlay.js](../src/ui/debug-overlay.js) cung cấp lớp phủ chỉ đọc **Hitbox Debug** (`F3`) và **Monster AI Debug** (`F4`). Xem [hướng dẫn mở rộng](scaling-guide.md).
- Chơi lại tạo lượt mới ngay. Khi rời trận, `clearEncounter()` chỉ chốt bỏ cuộc nếu còn lượt solo đang hoạt động. `resetMatchState` tạo lại dữ liệu trận, điều khiển và hiệu ứng, giữ đồng hồ hoạt ảnh và mức chất lượng. `leaveHunt()` đưa người chơi solo về trước Hunt Board. Nhánh co-op vẫn về màn hình đầu.
- [Kiểm thử chơi đơn](../tests/solo.test.mjs) bao phủ quyền sở hữu, biến thể, đổi vũ khí, bỏ cuộc, chơi lại, kết quả trùng và cách ly với trận Node.

### Khung và nút dùng chung

ADLaM Display dùng cho tiêu đề và biển hiệu. Google Sans dùng cho nội dung và số liệu. CSS dùng `--pop` và `--ui-font`, Canvas dùng `DISPLAY_FONT` và `UI_FONT`. Hai font và giấy phép OFL được đóng gói cùng game.

`src/styles/main.css` nạp các thành phần trong `src/styles/common/` cho mọi màn hình. Dùng `ink-panel--strip` cho thông báo, `ink-panel--speech` cho thoại có mũi chỉ và `game-button--tertiary` cho nút nền mực có hoặc không có phím tắt.

`src/styles/common/ink-panel.css` tạo nền mực bán trong suốt bằng `::before`. Thêm `ink-panel` và biến thể phù hợp vào phần tử chứa. Nền chỉ cắt lớp màu để giữ vùng bấm và viền focus. Điều chỉnh `--ink-opacity` trên phần tử để đổi độ đậm của nền. Hai biến thể `--hunter` và `--boss` khớp với kích thước Canvas của HUD.

```html
<p class="ink-panel ink-panel--speech">Welcome to the village!</p>
```

Dùng `ink-panel ink-panel--frame` cho hộp thoại mực đen. Đặt `--frame-width` trên khung để thay đổi chiều rộng. `ink-frame-body` cuộn độc lập trên màn hình thấp. Nhóm `ink-options` dùng cho các lựa chọn có biểu tượng.

```html
<dialog class="ink-panel ink-panel--frame" aria-labelledby="panelTitle">
  <header class="ink-frame-header">
    <h2 class="ink-frame-title" id="panelTitle">Settings</h2>
    <button type="submit" form="panelBody" aria-label="Close Settings" class="game-button game-button--quaternary ink-close">×</button>
  </header>
  <form method="dialog" id="panelBody" class="ink-frame-body">
    <button type="submit" class="game-button game-button--quaternary ink-confirm">Done</button>
  </form>
</dialog>
```

`src/styles/game-frames.css` dùng khung SVG trong `src/assets/frames/`. Thêm `game-frame` vào phần chứa và `frame-heading` vào tiêu đề. Viền ghép từ chín phần để giữ tỉ lệ góc khi thay đổi chiều rộng và chiều cao. Biến CSS `--corner` đặt kích thước góc. Chừa khoảng trống trên tiêu đề và đặt vùng cuộn ở phần nội dung bên trong khung. Dùng `frame-tile` cho ảnh chữ nhật vát góc, `frame-ribbon` cho dải tên và `frame-gem` cho viên đá đánh dấu.

```html
<section class="game-frame">
  <h2 class="frame-heading">Maps</h2>
  <div class="board-list"></div>
</section>
```

`src/styles/common/game-buttons.css` cung cấp bốn kiểu nút. Primary dùng gỗ, da, dây thừng và đinh tán. Secondary dùng da khâu chỉ và đinh tán. Hai kiểu này dùng SVG trong `src/assets/buttons/`. Tertiary dùng nền mực của `ink-panel.css`, hỗ trợ phím tắt trong `kbd`. Kiểu thứ tư `game-button--quaternary` dùng trên khung mực, hỗ trợ trạng thái `aria-pressed` và lớp `ink-confirm` cho nút xác nhận. Đặt nhãn nút Primary và Secondary trong `span`. Lời thoại NPC dùng `ink-panel--speech` trên `#vSpeech`, bám theo vị trí người nói do `streetLife` trả về.

```html
<button type="button" class="game-button game-button--primary"><span>START GAME</span></button>
<button type="button" class="game-button game-button--secondary"><span>Graphic</span></button>
<button type="button" class="game-button game-button--tertiary"><kbd>F</kbd><span>Talk</span></button>
```

Trong CSS của từng màn hình, đặt `font-size` để thay đổi chiều cao và kích thước hai đầu nút. Chiều rộng mặc định theo nhãn. Có thể đặt `width` để căn đều các nút cùng hàng. `border-image` chỉ kéo giãn phần giữa. Dùng thuộc tính `disabled` khi hành động chưa khả dụng.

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
| Chỉ số Hunter và thông số riêng của boss | `src/content/balance.ts`, `monsters/cindercrest-wyvern/definition.ts` |
| Tên, mô tả đòn, hồi Weapon Art, độ hao sắc, thông số combo | `src/content/weapons.ts` |
| Lưỡi kiếm, cán, khiên, cung, bao kiếm, phụ kiện | `src/weapons/model.js` |
| Quầng sáng, tia sét, lửa, dây cung và hình thu nhỏ | `src/weapons/glow.js` |
| Giáp và các lớp vẽ Hunter | `src/hunter/armor.js`, `draw.js` |
| Nhịp chân, dáng tay, vung kiếm, trúng đòn và lăn né | `src/hunter/motion.js`, `controller.js`, `sprint.js` |
| Hành động, vật phẩm, móc và cưỡi quái | `src/hunter/actions.js`, `equipment.js` |
| Xử lý vũ khí, cung, trạng thái và sát thương | `src/combat/weapons.js`, `bow.js`, `status.js`, `damage.js` |
| Chọn vùng trúng đòn và tính sát thương | `src/combat/rules.ts`, `zones.js` |
| Lựa đòn và hành vi Wyvern | `src/wyvern/patterns.ts`, `brain.js`, `controller.js`, `skills/` |
| Tư thế, khớp, cánh, hàm, đuôi và lớp vẽ Wyvern | `src/wyvern/skeleton.js`, `draw.js` |
| Đấu trường (`arenas/`), hiệu ứng môi trường dùng chung (`shared/`) và làng (`village/`) | `src/world/` |
| Hitstop, rung màn hình, hạt, cảnh báo, vệt kiếm | `src/effects/` |
| Bảng chọn, HUD, radar, vật phẩm, menu kết quả | `index.html`, `src/ui/` và `src/styles/` |

## Thêm nội dung

### Vũ khí

[Công thức sát thương và hiệu ứng](scaling-guide.md#6-công-thức-chiến-đấu--lưu-trữ) áp dụng trong bước mô phỏng. Chỉ số được tổng hợp khi chuẩn bị trận, hiệu ứng tính theo từng lần trúng và bộ phận.

[Hướng dẫn mở rộng nội dung](scaling-guide.md) mô tả các danh mục, cách thêm biến thể trong `src/content/weapons/equipment.ts`, chỉ số, model và kiểm tra liên kết. `ui/quest-board.js` chọn nhiệm vụ theo ID. `prepareQuest` kiểm tra điều kiện mở khóa và chốt cấu hình bất biến cùng trang bị qua `prepareHunt`. Khi chơi lại, dùng mã nhiệm vụ của lượt vừa kết thúc và tính lại vật tư từ hồ sơ. `simulation.js` kiểm tra hạn giờ trên đồng hồ săn. `combat/damage.js` đếm số lần Hunter gục và gọi `reviveHunter` nếu còn lượt. `game/quests.ts` kiểm tra mục tiêu khi kết thúc và khi chốt thưởng.

Sáu vị trí hiện đi theo thứ tự Great Sword, Long Sword, Dual Blades, Hammer, Bow, Charge Blade. Thứ tự này còn được dùng trong logic theo chỉ số, hình minh họa, CSS và menu vòng. Trước khi muốn thêm nhiều vũ khí, hãy chuyển dần các nhánh theo số sang tra cứu `WeaponId` và tạo các ô chọn từ danh sách `ARMS`. Khi thêm một vũ khí mới, cần làm cả phần thông số, hành động, tư thế tay, hình vũ khí, vị trí trong menu và kiểm thử hai hướng. Chỉ thêm tên vào danh sách sẽ chưa đủ.

Muốn đổi ngoại hình của một vũ khí hiện tại, sửa hàm tương ứng trong `model.js`. Hướng dọc lưỡi là trục +X, gốc là vị trí gắn ở cán. Kiểm tra kích thước lớp `foundry` trong `glow.js` để tránh cắt mép quầng sáng. Thử lúc chọn, đứng, chạy, kéo cung hoặc cất kiếm, tấn công và giữ X.

### Boss và đấu trường

Để thêm đòn mới cho Wyvern hiện tại, khai báo thời lượng, chi phí và các mốc dùng chung ở [attacks.ts](../src/content/monsters/cindercrest-wyvern/attacks.ts). Dùng các mốc đó cho chuyển động khớp, thời điểm gây sát thương và dấu hiệu cảnh báo. Viết test cho đòn mới khi cánh hoặc đuôi đã mất.

Game phát hành một trận `verdant-hollow`. [Cấu hình trận](../src/content/encounters.ts) ghép [Verdant Hollow](../src/content/maps/verdant-hollow.ts) với [Cindercrest Wyvern](../src/content/monsters/cindercrest-wyvern/definition.ts). Trình duyệt và Node tạo dữ liệu riêng cho từng trận qua `resetHunt`. [Hướng dẫn mở rộng](scaling-guide.md) mô tả các điểm đăng ký và cách kiểm thử. Trạng thái chung của boss nằm trong `game/boss-state.ts`, tách khỏi dữ liệu riêng trong `wyvern/actor.ts`. Mỗi hồ sơ có thể cấu hình chuyển pha và chiêu theo hành vi. Map chọn lớp cảnh và luật môi trường riêng. Luật chạy trong mô phỏng, trình duyệt tra phần vẽ theo cùng ID môi trường trong `world/shared/environment-view.js`.

## Quy trình kiểm tra

- Chạy `npm test` khi thay luật hoặc animation. Các bài kiểm thử tích hợp mô phỏng DOM và Canvas, kiểm tra tọa độ, trạng thái và kết quả trận. Chúng không đánh giá chất lượng hình ảnh hay FPS thật.
- Chạy `npm run typecheck` cho TypeScript strict và lượt kiểm tra JavaScript với `tsconfig.browser.json`. Khi chuyển một module JS sang TS, cập nhật các import có đuôi file trong cả mã nguồn lẫn kiểm thử.
- Chạy `npm run check` trước khi chia sẻ. Trong trình duyệt, thử chọn vũ khí, bấm Hunt Start, đổi hướng khi đánh, né, dùng vật phẩm, mở hai menu vòng, tạm dừng và chơi lại.
- Bản web được Vite đóng gói. `tools/offline.mjs` nhúng CSS, font và JavaScript vào HTML, đồng thời giữ giấy phép font. Bộ đóng gói sẽ báo lỗi nếu phát sinh nhiều file JS, tải động hoặc tài nguyên rời. Khi bổ sung ảnh hay bản đồ lớn, quyết định rõ tài nguyên nào cần đưa vào bản offline và mở rộng bộ đóng gói cùng kiểm thử tương ứng.


## Những ràng buộc dễ bỏ sót khi sửa game

Các đường dẫn trong phần này tính từ `src/`, trừ khi có ghi khác.

### Đồng hồ và vòng đời của một trận

- `game/state.js` giữ bốn nhóm dữ liệu dùng chung. `session` chứa lượt săn, `controls` chứa ý định của người chơi, `feedback` giữ hiệu ứng và `viewport` giữ bộ đệm hình cùng camera. `session.weapon` là vị trí vũ khí xuất phát dùng cho mô phỏng. Trong menu solo, đọc trang bị từ `solo.profile`. Trong trận, dùng `session.player.weapon` vì đổi bằng X trong Training có thể khiến hai giá trị khác nhau.
- `game/hunt.js` tạo lại Hunter, Wyvern, thống kê và các đối tượng như bẫy, đạn và bộ phận rơi. Khi thêm trạng thái, thử chơi lại sau cả thắng và thua. `session.time` dùng cho hoạt ảnh, `session.elapsed` đo thời gian săn. Pause là cờ riêng. Các màn hình theo thứ tự `title → village → play → ending → result → village` khi đi săn solo.
- `game/loop.js` đổi mili giây sang giây, giới hạn bước đơn ở 0,05 giây và có thể chia khung chậm thành nhiều bước. `game/simulation.js` xử lý menu vòng trước khi kiểm tra hitstop. Khi hết hitstop, đồng hồ chịu ảnh hưởng của menu và chuyển động chậm, rồi mới đến Hunter, Wyvern nếu trận chưa kết thúc, hoạt ảnh và hiệu ứng. Camera dùng delta trả về từ bước mô phỏng trên trình duyệt. Tránh đưa đếm hồi chiêu vào hàm vẽ.
- `game/finish.js` chặn kết thúc lặp. Chờ pha `ending` xong mới dựng tổng kết bằng `ui/results.js`. Tỷ lệ sát thương được làm tròn có phân bổ phần dư.

### Bàn phím và chuột

| Tình huống | Hành vi cần bảo toàn | Mã liên quan |
| --- | --- | --- |
| Giữ chuột trái, nhấn A/D | Khi cận chiến, hướng mới nhất điều khiển hình, chuyển động và đòn đánh. Có bộ đệm thao tác trong hitstop. | `input/commands.js`, `input/buffer.js`, `hunter/controller.js` |
| Kéo cung | Chuột ngắm, A/D di chuyển, W nhảy. Giữ được cấp 3 đến khi nhả chuột. T phủ lại tên. | `input/pointer.js`, `combat/bow.js`, `hunter/equipment.js`, `effects/bow.js` |
| Bám Wyvern bằng F | Khi cưỡi, chuột trái đánh, chuột phải húc tường theo hướng, Space nhảy xuống. | `hunter/equipment.js`, `bosses/controller.js` |
| Giữ Tab hoặc X (chỉ Training) | Nhấn nhanh không mở. Rê chuột rồi thả để chọn, đưa về tâm để hủy. Esc ưu tiên đóng vòng ở cả hai chế độ. | `input/bindings.js`, `ui/wheel.js` |
| Trong làng | A/D đi ngang 2D, Shift chạy, F tương tác, Esc mở menu hoặc đóng lớp hiện tại. Click công trình ở xa để tự đi tới trạm. | `input/bindings.js`, `ui/village.js`, `game/village.js` |
| Tạm dừng, mất focus, chơi lại | Esc tạm dừng trận solo. Khi mất focus hoặc chuyển tab, game chỉ xóa phím giữ và lệnh chờ. Backspace rời trận co-op. R trong trận kích hoạt Art, R ở kết quả chơi lại. F11 là phím toàn màn hình của trình duyệt. | `input/bindings.js`, `ui/menus.js`, `input/buffer.js`, `ui/panels.js` |

Với vũ khí tầm xa, `input/pointer.js` đảo phép biến đổi `battleTransform()` của camera để tính lại điểm ngắm trong thế giới, kể cả khi chuột đứng yên. Menu vòng tạm ngưng cập nhật ngắm. `combat/ranged.js` tính góc bắn và giao điểm của tia với vùng tròn. Bow dùng chung `arrowHits` cho đường ngắm và va chạm từng bước. Mũi tên thường chốt điểm ngắm khi nhả chuột, Spread Shot và Dragon Piercer chốt lúc bắn. Trong mô phỏng Node, gọi `match.aimAt(x, y)` với tọa độ thế giới. Khi chưa có tọa độ, Bow giữ cách chọn mục tiêu phía trước bằng bàn phím.

`bowPose` trong `hunter/motion.js` dùng ba tư thế kéo và nhả dây. `content/weapons.ts` lưu các mốc lực, kích thước tên, thời điểm nhả Spread Shot và Dragon Piercer. `weapons/model.js` vẽ ba mẫu tên băng cùng điểm gắn dây và đầu tên. `weapons/glow.js` lưu lớp vẽ theo cấp. Spread Shot dùng mẫu cấp 3. Hiệu ứng hút lá và bụi lấy vị trí tay cầm và góc cung của Hunter.

`combat/ranged.js` hợp nhất đoạn xuyên các vùng trúng chồng nhau theo từng bước. Dragon Piercer cắt ngay khi chạm và sau mỗi 48 đơn vị đi trong mục tiêu. `remaining` giữ khoảng cách đến nhát kế tiếp, `hits` giới hạn hao lớp phủ một lần cho mỗi bộ phận. Ở solo, nhát đầu giữ hitstop theo sát thương và mỗi nhát tiếp theo cộng thêm 23 ms. Co-op giữ đồng hồ chung. Snapshot gửi tuổi thọ còn lại của tên và các hiệu ứng `bow` cho `effects/arrows.js` và `effects/dragon.js`. Mọi sát thương được tính trong mô phỏng.

Khi thay phím, xem cả hướng dẫn trong HTML gốc, nhãn HUD, nội dung trong `content/weapons.ts` và kiểm thử điều khiển. Các nút ở màn hình đầu, menu tạm dừng và tổng kết nhận click. Các chỉ báo chiến đấu để chuột đi qua tới Canvas.

### Sáu vũ khí và động tác

| Vị trí | ID | Hàm vẽ chính | Nhánh cần xem |
| --- | --- | --- | --- |
| 0 | `great` | `greatCrystal` | Tích lực, quá ngưỡng và tackle |
| 1 | `long` | `emberKatana` | Spirit, counter và điều kiện dùng Art |
| 2 | `dual` | `roseTalon` | Hai tay, combo 4 nhịp, counter lướt lưng, Demon Dance và độc |
| 3 | `hammer` | `violetMaul` | Ba cú đập mạnh dần, Golf Swing phản đòn và Meteor Slam |
| 4 | `bow` | `frostBow` | Dây cung, đạn xuyên nhiều vùng và lớp phủ |
| 5 | `chargeBlade` | `chargeSword` | Khiên lớn vàng ánh kim (`chargeShield`), combo 3 nhịp, giữ chặn liên tục, Perfect Block phản sóng xung kích và rìu morph SAED (`chargeAxe`) nổ dây chuyền 6 cột sét gây Paralysis |

- Chỉ số trong `ARMS` khớp sáu vị trí đầu của `foundry` trong `weapons/glow.js`. Vị trí 6–9 đang dành cho khiên, bao kiếm, ống tên và mũi tên. Đừng dùng vị trí 6 cho vũ khí mới khi chưa tách phụ kiện. Kiểm tra `illustrate`, các nút HTML, ô menu vòng, `styles/weapons.css`, `styles/wheel.css` và các vòng lặp test giả định sáu ô.
- `swings` mô tả số lần chạm, thời điểm chạm đầu tính theo tỷ lệ thời lượng, sát thương và tầm. `combat/weapons.js` xử lý các đòn theo bảng, còn chém thường của Great Sword và Long Sword nằm ở `hunter/controller.js`. `greatSword` trong `content/weapons.ts` nối mốc chạm, tầm, sát thương và chiều dài lưỡi với pose. True Charge phát một va chạm nền tại nhịp bổ, kể cả khi trượt Wyvern. Co-op gửi hiệu ứng này trong snapshot. `hunter/actions.js` đặt lại bộ đếm qua `act`. Độ sắc theo từng vũ khí nằm ở `sharps`, còn hồi Art là `artCD` trên Hunter.
- `weaponEdge` khai báo dung lượng độ bền và hệ số hao của sáu vũ khí. `combat/status.js` quy đổi hao mòn sang phần trăm theo dung lượng. `sharps` lưu phần trăm để HUD, mài kiếm, phủ tên và checkpoint co-op dùng chung thang 0–100.
- `hunter/motion.js` lấy quãng đường di chuyển thực để đặt chân, nhả điểm tiếp xúc khi đổi hướng và trộn tư thế cũ với mới. `core/math.ts` cung cấp `hinge` cho khớp hai đoạn. `hunter/draw.js` dùng chung tư thế đã tính cho thân, trang bị và dư ảnh. Kiểm tra cả hai hướng, chân chống trượt, chuyển từ chạy sang đứng, nhảy, lăn và đổi vũ khí.
- Dấu va chạm của vũ khí dùng `weaponScar` trong `effects/feedback.js`, mờ dần và bị xóa sau 1,5 giây mô phỏng. Dấu do quái hoặc môi trường tạo vẫn dùng `scar` như trước.
- Great Sword dùng lưỡi obsidian đen từ `weapons/model.js` và khói tím trong không gian lưỡi kiếm từ `weapons/glow.js`. Lớp viền động lấy màu của từng cấp khi tích lực. Biểu tượng dùng chung model và aura với Hunter.
- Màng chắn Tackle và hiệu ứng tích lực dùng không gian cục bộ của từng Hunter, nên đồng đội thấy đúng hướng trong co-op. `effects/greatsword.js` lấy mốc tích lực và pose để vẽ vòng sáng quanh vai, tia lóe và vệt bổ. Click nhanh dùng vệt bổ trắng gọn hơn. Charge Slash cấp I–III gửi điểm chạm nền trong snapshot, kể cả khi trượt, để vẽ cột năng lượng và sóng lan. True Charge kéo kiếm ra sau trong ba nhịp hút khí, rồi dùng `greatSword.judgment.strikeSpan` cho nhịp bổ ngắn ngay trước điểm chạm. Ba tia sét hội tụ từ mép trên camera về điểm va chạm đã gửi trong snapshot.
- Vệt bổ của True Charge mở theo góc lưỡi và dùng lớp aura đen viền tím. Snapshot va chạm lưu vị trí cán, góc và chiều dài lưỡi để vệt mờ dần tại điểm bổ trong cả solo và co-op.
- Charge Armor giảm sát thương trực tiếp 35% ở cấp II và 50% ở cấp III hoặc khi dùng True Charge. Hunter giữ thế tích lực hoặc vung kiếm khi bị đánh cho tới nhịp chạm chính. Tích quá ngưỡng dùng mức bảo vệ của cấp II. HUD và mô phỏng lấy cửa sổ bảo vệ từ cùng quy tắc trong `combat/rules.ts`.
- Long Sword dùng chung bảng màu Spirit cho lưỡi và vệt chém. `hunter/motion.js` chuyển mũi kiếm qua cùng phép biến đổi với model và ghi quỹ đạo trong mỗi bước animation. Spirit Roundslash có ba nhịp: chém chéo xuống, chém hất lên và xoay hông quét ngang. Lưỡi kiếm thu hẹp theo góc nhìn khi đi qua giữa nhịp quét ngang. Vệt bám mũi kiếm và bắt đầu lại khi Hunter đổi hướng. Iai Spirit Slash chuyển từ thế tra kiếm sang lướt tới nếu đỡ đúng nhịp. Spirit Helm Breaker dùng màu Spirit lúc kích hoạt. Khi Art kết thúc hoặc bị ngắt, thanh Spirit về trắng và xóa tiến độ lên cấp. Các hit của Art không tự nạp Spirit. Helm Breaker và Plunging Slash phát sóng tại điểm mũi kiếm đáp. Snapshot co-op gửi điểm, hướng và tuổi của hiệu ứng. `effects/longsword.js` vẽ ba vệt cắt trễ của Iai và bảy vệt cắt trễ của Helm Breaker theo tuổi hiệu ứng. Sát thương được xử lý ở nhịp phản đòn và các mốc chạm trong mô phỏng.
- Roundslash có hệ số rung riêng trong `content/weapons.ts`. Khi Iai phản đòn thành công, mô phỏng gửi điểm cắt để cảnh chiến đấu vẽ một vệt trắng ngang theo chiều rộng màn hình. Vệt bắt đầu mờ trong hitstop và dùng cùng đồng hồ hiệu ứng camera ở solo và co-op.
- R kích hoạt Weapon Art trên mặt đất hoặc khi Hunter đang ở trên không. Bộ đệm input giữ R trong nhịp nối từ đòn thường sang Art. Hunter giữ độ cao lúc kích hoạt. Spirit Helm Breaker kéo kiếm sâu ra sau trước nhịp bổ, rồi điều chỉnh tốc độ rơi theo độ cao và phát các vệt cắt trễ khi đáp. Trong trận săn, mọi Weapon Art dùng cùng bộ đếm hồi 5 giây theo đồng hồ mô phỏng. Sân tập đặt `artCD` bằng 0 sau khi kích hoạt.
- Dual Blades định nghĩa thông số ở `dualBlades` trong `content/weapons.ts`, tạo hình hai tay ở `dualBladesPose` trong `hunter/motion.js` và hiệu ứng riêng ở `effects/dualblades.js` (`dualBlades` trong snapshot co-op). Đòn chuột trái nối 4 nhịp (`cross`, `rising`, `whirl`, `fang`). Chuột phải vào thế `dbCounter`; khi đỡ trúng đòn quái sẽ chuyển sang `spine` (Heavenly Blade Dance) xoay lướt dọc toàn bộ thân trên Wyvern theo `session.rig` từ đầu tới đuôi hoặc ngược lại và gây sát thương liên tục. Weapon Art `R` kích hoạt `Demon Dance` gồm 10 nhịp chém liên hoàn và đòn kết liễu chữ X.

- Hammer dùng `hammer` trong `content/weapons.ts` để đồng bộ mốc chạm với `hammerPose` và `hammerStep`. Ba nhịp `pound` đều nện xuống, tăng dần góc lấy đà, độ rộng vệt, độ lún và hitstop. Giữ chuột phải tụ lực từ cấp 1 và giữ được cấp 3. Khi tụ lực, Hunter xoay búa để lưỡi rìu hướng xuống. Cả lúc tụ lực và lúc nện, góc chạm đất phụ thuộc điểm thấp nhất trên lưỡi cong (`hammer.bevel`). `effects/hammer.js` dùng thời gian giữ đòn để hút gió và bụi vào đầu búa, đổi màu và lóe sáng mỗi lần lên cấp. `weapons/glow.js` vẽ mắt quỷ trên lớp kim loại tĩnh. Khi hất, `hammerStep` cho Hunter bật lên một lần từ mặt đất. `golfClash` so vùng phản đòn `hammer.golf.counterBox` với vùng đòn đánh đang hoạt động của Wyvern. Phản đòn thành công phát hiệu ứng `clash` ngay và tăng sát thương cùng tích choáng cho một cú hất. Hai mốc hitstop riêng của phản đòn là `clashStop` lúc va chạm và `counterStopScale` khi gây sát thương.
- Meteor Slam tính quãng lao theo khoảng cách lúc bật nhảy. Giữ hướng tiến để lao hết tầm. Sau cú nện, `session.eruptions` lưu người tung đòn, vị trí, hướng, tuổi và những khối đá đã trúng. `stepEruptions` chạy sau bước Wyvern và đối chiếu đá đang trồi với các vùng cơ thể theo `session.rig`. Mỗi khối chỉ trúng một lần, có hitstop ngắn ở solo, không tiêu hao thêm độ sắc và không tích choáng. `combat/meteor.js` tính đường bao cho cả va chạm và hình vẽ. Snapshot co-op gửi hiệu ứng `hammer` để `effects/hammer.js` vẽ theo cùng thời gian.
- Ngưỡng Stun của Wyvern bắt đầu ở `encounter.stunThreshold`, tăng thêm `encounter.stunIncrease` mỗi khi đủ điểm gây choáng. Ngưỡng dùng chung cho cả đội và đặt lại khi bắt đầu trận mới. Đòn đánh trong trạng thái `down` không tích thêm điểm choáng. Ngã do nguyên nhân khác không tăng ngưỡng.
- Paralysis có ngưỡng riêng `shockThreshold`, dùng chung cho Spread Shot và Charge Blade (đặc biệt mạnh ở đòn SAED nổ dây chuyền và Perfect Block). `encounter.paralysis` đặt ngưỡng ban đầu 210, tăng 105 mỗi lần tê liệt. Điểm `shock` giảm 2,5 mỗi giây mô phỏng và ngừng tích khi Wyvern đang nằm gục hoặc tê liệt. Trong thời gian `para`, hồ quang vàng bám theo khớp và huy hiệu sét thay cho sao Stun.

- Khi bám Wyvern, `rideStep` phát hiệu ứng `mount` ở điểm móc với `beat = 0`. Mỗi đòn `grip` hoặc `ride` phát nhịp 1 đến 3 tại vị trí `hitContact` của vùng trúng đòn. Snapshot co-op gửi cả bốn nhịp cho người chơi cùng phòng.

### Thời gian hiệu ứng và kháng

- `combat/buildup.js` xử lý nhịp sát thương độc lập bằng `periodicTicks`. Hunter có hai bộ đếm lẻ `burnClock` và `poisonClock`. Mỗi hiệu ứng chỉ tính phần thời gian còn hiệu lực trong bước cuối. Uống thuốc xóa cả hai bộ đếm. Các thông số Hunter ở `content/balance.ts`.
- Ngưỡng độc, thời gian giữ điểm, tốc độ giảm và kháng Flash, Trap thuộc cấu hình từng boss. Ngưỡng hiện tại và số lần kích hoạt ở actor, khởi tạo lại trong `game/boss-state.ts`. `downCause` phân biệt choáng, Flash và ngã thông thường. Xem [bảng hiệu ứng](cindercrest-wyvern.md) và [test mô phỏng](../tests/conditions.test.mjs).

### Sát thương và cơ thể Wyvern

- `wyvern/skeleton.js` tạo khớp ở hệ tọa độ cục bộ hướng trái. `combat/zones.js` dùng `localPoint` chuyển sang tọa độ thế giới cùng chiều với hình vẽ. `combat/rules.ts` chọn vùng theo hướng, khoảng cách, khả năng với tới cánh. Cung dùng đường bay trong `combat/bow.js`.
- `wyvern/contact.js` kiểm tra va chạm của hàm, các đốt đuôi, cú húc và luồng lửa. Khung xương của bước trước giúp kiểm tra khoảng quét giữa hai bước. `wyvern/anatomy.js` tạo các vùng trúng đòn cho cả bốn chân và sừng mũi còn nguyên.
- `wyvern/skill-art.js` vẽ hiệu ứng theo tư thế và các mốc tấn công. Dư chấn của Stomp, Dive và Fire Rain dùng sự kiện `terrainImpact` trong `feedback.fx`, gửi sang co-op cùng các hiệu ứng khác. Cảm giác giật khi trúng đòn lấy từ `reaction` và `force` trên Boss, tính vào khớp trước khi vẽ.
- `wyvern/gait.js` tính pha bước theo quãng đường có dấu sau khi giới hạn vị trí trong bản đồ. Bàn chân giữ điểm tiếp đất khi đi đều. Co-op nội suy pha bước liên tục cùng vị trí Boss.
- `wyvern/draw.js` ghép các lớp theo khung xương và tính độ sáng của khe giáp theo nhịp thở, cơn thịnh nộ và đòn lửa. `wyvern/flames.js` vẽ các cụm lửa theo khớp còn nguyên và đồng hồ mô phỏng. `wyvern/head.js` vẽ đầu, sừng và hàm. `wyvern/wing.js` dựng màng theo các ngón cánh. `wyvern/carapace.js` vẽ thân, cổ, chân và đuôi. Các phần tách rời dùng lại cùng hàm vẽ.
- Kháng của Hunter và Monster nối với `combat/attributes.ts`. `combat/parts.js` kiểm tra khựng sau phá bộ phận và phản ứng riêng của chiêu. `combat/buildup.js` giảm điểm khựng và thời gian hồi theo bước mô phỏng. Checkpoint cũ khởi tạo cả hai bằng 0.
- `combat/status.js` tính hệ số và hao sắc, `combat/buildup.js` xử lý tích điểm và hiệu lực theo thời gian, `combat/parts.js` xử lý vết thương và phá bộ phận. `combat/damage.js` áp dụng sát thương có giới hạn theo HP còn lại rồi cập nhật `session.stats`. Hitstop và lực rung của đòn đánh dùng lượng HP thực mất; điểm va chạm nằm về phía đòn đến trên vùng đã chọn. Độc trong `combat/buildup.js` là đường trừ HP riêng, ghi vào thân và giữ ít nhất 1 HP. Kiểm tra tổng thống kê bằng HP tối đa trừ HP hiện tại.
- Với [Cindercrest Wyvern](cindercrest-wyvern.md), đầu vỡ kéo dài một số đòn lửa. Cánh vỡ loại `wingBlast` và làm yếu `dive`. Cắt đuôi loại `infernalTail` nhưng vẫn cho phép quét ngắn bằng `tail`. Vẫn kiểm tra tầm quét nếu đang giữa đòn. `wyvern/anatomy.js` chụp lại khớp để tách hai sừng trên đầu, sừng mũi và một vảy má, cánh gần người xem hoặc phần đuôi sau khớp số 3. Rig cập nhật ngay sau khi vỡ, nên vùng trúng đòn cánh chỉ còn trên cánh rách. `effects/feedback.js` cập nhật bộ phận rơi theo bước mô phỏng và `wyvern/draw.js` vẽ chúng trong cảnh chiến đấu.
- Khi thêm đòn, đối chiếu `wyvern/patterns.ts`, `brain.js`, `controller.js`, `skills/`, `skeleton.js` với `effects/warnings.js`. Mưa lửa khóa các điểm rơi trước lúc phun. Đòn bị ngắt trong lúc lấy đà sẽ xóa các điểm chờ. Cầu lửa đã phun tiếp tục bay và kiểm tra trúng đòn theo đồng hồ mô phỏng. Bẫy môi trường có logic riêng trong `world/shared/hazards.js`.

### Ghép hình và HUD

`core/canvas.js` dùng biến ngữ cảnh `c` có thể đổi khi vẽ lớp tạm. Dùng `layer` cho hình tĩnh và cặp `save` / `end` cho phép biến đổi. `path` lưu hình theo chuỗi đường dẫn, nên tránh tạo chuỗi mới liên tục cho từng khung. `world/arenas/verdant/forest.js` dựng lớp nền rừng với cache riêng, `world/shared/atmosphere.js` cập nhật thời tiết. `scenes/battle.js` vẽ cảnh báo ở cả trước và sau quái, sau đó vẽ Hunter, hiệu ứng và thông báo.

`core/viewport.js` xử lý DPR, kích thước logic, camera và biến CSS `--u`. `scenes/battle.js` gọi HUD ở mỗi khung hình. `ui/hud.js` giới hạn nhịp vẽ các bảng lớn nhưng cập nhật ngay khi trạng thái thay đổi. Icon động và hiệu ứng trên nhân vật dùng cùng đồng hồ mô phỏng. `ui/hud.js`, `ui/radar.js` và `ui/supplies.js` dùng cả Canvas và DOM. HUD Hunter và HUD Wyvern dùng chung chiều rộng tham chiếu. Đồng hồ nằm dưới phần trang bị. Gợi ý theo ngữ cảnh dùng chữ trên nền đen mờ dưới cụm điều khiển. `ui/conditions.js` vẽ biểu tượng bên phải hai thanh máu. Vòng màu rút theo tỉ lệ thời gian còn lại trên thời lượng lúc kích hoạt. HUD và `ui/notifications.js` dùng chung biểu tượng, màu chính và màu phát sáng từ `ui/conditions.js`. Đỏ sáng biểu thị tăng sức tấn công, vàng kim biểu thị phòng thủ và di chuyển có lợi. Mỗi loại bất lợi mang màu riêng. `world/shared/trap.js` vẽ bẫy trên đất và hai lớp rễ trước và sau Wyvern theo thời gian bị trói. `effects/conditions.js` vẽ đom đóm hồi máu, lửa, độc, sao và tia điện theo đồng hồ mô phỏng. CSS toàn cục phụ thuộc vào thứ tự import trong `styles/main.css`. Khi chỉnh bố cục, kiểm tra menu, HUD, hai vòng chọn và màn hình kết quả ở nhiều kích thước cửa sổ máy tính.
