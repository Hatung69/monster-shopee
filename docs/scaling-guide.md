# Hướng dẫn mở rộng nội dung (Scaling Guide)

Tài liệu này gom toàn bộ quy trình thêm nội dung mới vào Monster Shopee: **Monster**, **Map**, **Vũ khí biến thể**, **Giáp & Kỹ năng**, **Item**, **Quest / Reward / Recipe**, cùng các quy tắc tính toán, lưu trữ và kiểm tra.

Mọi dữ liệu phát hành tập trung trong [catalog.ts](../src/content/catalog.ts) theo ID ổn định (`a-z`, `0-9`, `-`, giữ nguyên ID cũ như `chargeBlade`). Dữ liệu catalog bị đóng băng sâu (`freezeData`); số lượng, độ bền và tiến trình luôn nằm trong hồ sơ (`HunterProfile`) hoặc trạng thái trận (`session`).

---

## 1. Thêm Monster mới

1. **Khai báo hồ sơ** trong `src/content/monsters/<ten-boss>/definition.ts` theo `BossProfile` ([encounter-types.ts](../src/content/encounter-types.ts)):
   - Đặt `hp`, `stars`, `element`, tốc độ, năng lượng, kháng nguyên tố (`resistances`, `partResistances`), kháng trạng thái (`statusResistances`, `partStatusResistances`), `stagger`, `phases`, `attacks` (các đòn bị Flash hạ dài), `ailments`, `attackElements`.
   - `multipliers` khai báo mọi vùng nhận sát thương (bắt buộc có `body`). Vùng phá được cần có đủ `breakThreshold` và `toppleDuration`. `roles` gán `head`, `high`, `rear`, `sever` (để `''` nếu không có).
2. **Đăng ký Model (hình thể & hitbox)** trong [bosses/registry.js](../src/bosses/registry.js) (tham khảo [wyvern/anatomy.js](../src/wyvern/anatomy.js)):
   - Khởi tạo trạng thái gốc qua `createBossState` ([boss-state.ts](../src/game/boss-state.ts)), bổ sung trạng thái riêng của boss.
   - Cung cấp `skeleton`, `zones`, `head`, `grip`, `spineWaypoints` (ít nhất 2 điểm cho Dual Blades), `detachPart`, `danger`, `interrupt`, `finish`, `serialize`, `restore`.
3. **Đăng ký AI & Hành vi** trong [bosses/actions.js](../src/bosses/actions.js):
   - Tái sử dụng [bosses/controller.js](../src/bosses/controller.js) (đạn, trạng thái, bám, va tường, địa hình, bẫy), `setMove`, `topple`, `hitHunters`, `chooseTarget`.
   - Luôn chuyển chiêu qua `setMove` để tăng `moveSequence` (ngắt sạch đòn cũ). Dùng `onBreak` để hủy chiêu phụ thuộc bộ phận đã vỡ.
   - Giữ Canvas ngoài các module mô phỏng Node.
4. **Đăng ký Phần vẽ** trong [bosses/views.js](../src/bosses/views.js) (tham khảo [wyvern/view.js](../src/wyvern/view.js)):
   - Cung cấp `titleBoss`, `monster`, `warnings`, `shadow`, `glow`, `drawPartDebris` và tùy chọn `backdropOverlay`. Phần vẽ chỉ đọc trạng thái.

---

## 2. Thêm Map & Environment Hazard mới

1. **Khai báo cấu hình Map** trong `src/content/maps/<ten-map>.ts` theo `ArenaProfile` ([verdant-hollow.ts](../src/content/maps/verdant-hollow.ts)): biên `left`/`right`, điểm xuất hiện boss & Hunter, khoảng cách tổ đội, `biome`, `landscape`, `environment`, `hazards`.
2. **Tương tác môi trường**:
   - Dùng `environment: 'none'` cho map trống, hoặc `'fallingObjects'` (xem [falling-objects.ts](../src/content/maps/falling-objects.ts)).
   - Nếu tạo cơ chế mới: đăng ký logic qua `registerEnvironment(id, handler)` trong [hazards.js](../src/world/shared/hazards.js) và phần vẽ cùng ID qua `registerEnvironmentView(id, draw)` trong [environment-view.js](../src/world/shared/environment-view.js).
3. **Cảnh quan đấu trường**:
   - Tạo thư mục `src/world/arenas/<ten-map>/` và đăng ký vào [arena.js](../src/game/arena.js) (tham khảo [verdant.js](../src/world/arenas/verdant/verdant.js)).
   - Cung cấp `build`, `title`, `mapBase`, `backdrop`, `foreground`, `overlay`, `trapArt`, `thumbnail`, `preview` (cache riêng theo map, cân bằng `save()`/`end()`).
4. **Ghép cặp Encounter**:
   - Thêm vào `maps`, `monsters` và `huntPairs` trong [encounters.ts](../src/content/encounters.ts). Hunter Board tự động nhóm các cặp theo map.

---

## 3. Thêm Vũ khí biến thể, Giáp & Công thức Lò rèn

### Biến thể vũ khí (cùng 6 lớp `ARMS`)
- Thêm vào mảng `variants` trong [equipment.ts](../src/content/weapons/equipment.ts). ID thẻ tự sinh dạng `variant-<id>`.
- Mốc cơ sở: `attack: 100`, `sharpness: 150`. Hỗ trợ `rarity`, `affinity`, `defense`, `element`, `status`, `skills`, `resistances`, `statusResistances`.
- Ngoại hình kế thừa model/icon/effect theo lớp, chỉnh được `hue`, `scale`, `grip`. Nếu cần hình vẽ riêng, đăng ký qua `registerWeaponPainter()` trong [appearance.js](../src/weapons/appearance.js).
- *Lưu ý:* Thêm **lớp vũ khí thứ 7** (khác 6 lớp hiện có trong `ARMS`) đòi hỏi refactor các nhánh phụ thuộc chỉ số `0..5` trong `controller.js`, `weapons.js`, `glow.js`, `wheel.css` và `index.html`.

### Giáp & Bộ giáp
- Khai báo trong [armor.ts](../src/content/armor.ts) (5 vị trí: `head`, `chest`, `arms`, `waist`, `legs`) và kỹ năng thụ động trong [attributes.ts](../src/content/attributes.ts).
- Bộ tính trang bị ([gear.ts](../src/game/gear.ts)) tự gom `setSkills` theo số món đang mặc của cùng bộ.

### Công thức Lò rèn (Smithy)
- Khai báo trong [recipes/definitions.ts](../src/content/recipes/definitions.ts) gồm `cost`, `materials`, `output` (`weapon` hoặc `armor`) và `upgradeFrom` (nếu là nhánh nâng cấp; không tạo chu trình).
- Nâng cấp giữ lại món cũ và thêm ID mới vào sở hữu. Giao diện Smithy tự động so sánh chỉ số (`Stat Comparison`) với món đang mặc.

---

## 4. Thêm Item mới (Material, Consumable, Throwable)

Mọi vật phẩm khai báo trong [items/definitions.ts](../src/content/items/definitions.ts):
- **Material**: `category: 'material'`, đặt `source: 'monster'` kèm `monsterId` (hoặc `'ore' | 'gathering' | 'special'`), `stack.storage`, `trade.sell`.
- **Consumable / Throwable**: thêm vào `fieldItems` với `rarity`, `stack: { storage, pouch }`, `trade: { buy, sell }` và `use: { duration, cooldown, effect }`.
- **Item Effect Registry** ([field-items.js](../src/hunter/field-items.js)):
  - Đã có sẵn 4 hiệu ứng: `buff` (tăng ATK/DEF cho Hunter), `debuff` (giảm ATK/DEF cho Boss hoặc Hunter), `cleanse` (giải độc/bỏng/debuff), `explode` (bom ném gây sát thương vùng).
  - Nếu thêm item dùng 4 hiệu ứng trên: **không cần sửa code hệ thống** — Shop, Pouch, Dynamic Item Wheel, HUD Buff/Debuff và Settlement tự hoạt động.
  - Nếu thêm loại hiệu ứng mới: đăng ký qua `registerItemEffect(type, handler)` trong [field-items.js](../src/hunter/field-items.js), thêm luật kiểm tra trong [validation.ts](../src/content/core/validation.ts) và lớp icon CSS trong [wheel.css](../src/styles/wheel.css).

---

## 5. Thêm Quest & Reward Table

- **Rewards** ([rewards/definitions.ts](../src/content/rewards/definitions.ts)): khai báo `gold`, `completion`, `hunt`, `bonus`, `firstClear`, `breaks` (theo tên bộ phận phá được của boss), `sever` với `{ item, min, max, chance }`.
- **Quests** ([quests/definitions.ts](../src/content/quests/definitions.ts)): gắn `encounterId`, `rewardTableId`, `requirements` (danh sách ID nhiệm vụ cần thắng trước), `objective` (`hunt` hoặc `break` kèm tên bộ phận), `timeLimit` (giây), `faintLimit` (mặc định 1).

---

## 6. Công thức chiến đấu & Lưu trữ

- **Sát thương Hunter → Monster** ([attributes.ts](../src/combat/attributes.ts), [status.js](../src/combat/status.js)):
  - Vật lý: `power × (attack / 100) × buff/debuff × sharpness × zone × crit(1.25 / 0.75)`.
  - Nguyên tố: `elementPower × moveScale × (1 - resistance)`, cộng cùng Blast sau phần vật lý, làm tròn một lần và chặn theo HP còn lại.
  - Tích trạng thái (`poison`, `burn`, `bleed`, `blast`, `sleep`, `stun`, `paralysis`): ngưỡng tăng sau mỗi lần kích hoạt; DoT giữ tối thiểu 1 HP và ghi vào `body`.
- **Sát thương Monster → Hunter**: nhân giảm sát thương từ `100 / (100 + defense)`, kháng nguyên tố theo chiêu (`attackElements`), buff/debuff phòng thủ và hệ số hành động (Tackle, Charge Armor, Guard).
- **Save/Load** ([save-service.ts](../src/game/save/save-service.ts), [validation.ts](../src/game/save/validation.ts)):
  - JSON v2 trong `localStorage` (`monster-shopee.solo` + `.backup`), ghi tuần tự, phát hiện xung đột giữa nhiều tab (`SaveConflict`).
  - Xác thực chặt tính nhất quán: tổng `clears <= hunts.won`, tổng `mastery <= hunts.won`, `bestTimesMs` chỉ tồn tại khi đã clear, `pouch` chỉ nhận item có `use` và không vượt `stack.pouch`.

---

## 7. Checklist kiểm tra khi thêm nội dung mới

```sh
npm run content:check   # Kiểm tra ID, tham chiếu, binding model/view/hazard/item và hình học hai hướng
npm run balance:check   # Kiểm tra phân bổ sức mạnh vũ khí, giáp, TTK ước tính và giá mua/bán
npm test                # Chạy bộ kiểm thử tự động
npm run build           # TypeScript strict + Vite build + gói HTML offline
npm run context:update  # Cập nhật docs/code-map.md khi thêm/sửa tệp nguồn
```

Trong trình duyệt (`npm run dev`), bật `F3` (Hitbox Debug) và `F4` (Monster AI Debug) trong trận hoặc sân tập Training để kiểm tra trực quan vùng va chạm, DPS và trạng thái AI.
