# Chỉ mục mã nguồn Monster Shopee

Tạo bằng `npm run context:update`. Dùng `npm run context:check` để phát hiện tệp đã đổi. Xem [kiến trúc](architecture.md) để hiểu luồng chạy.

Các đường dẫn rút gọn trong bảng game tính từ `src/`. Bảng liệt kê import nội bộ trực tiếp, kể cả kiểu và re-export. Tìm tên đường dẫn để xem nơi dùng. Chỉ mục không suy luận hành vi hoặc thứ tự gọi hàm.

## Game

| Tệp | Tên export | Import nội bộ |
| --- | --- | --- |
| [assets/sprites/fire-rain-fireball.sprite.js](../src/assets/sprites/fire-rain-fireball.sprite.js) | `sprite`, `atlasUrl` | — |
| [combat/bow.js](../src/combat/bow.js) | `shoot`, `bowTarget`, `projectiles` | `combat/damage.js`, `combat/zones.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js` |
| [combat/damage.js](../src/combat/damage.js) | `damage`, `strike`, `hurt` | `combat/rules.ts`, `combat/status.js`, `combat/zones.js`, `content/balance.ts`, `content/weapons.ts`, `core/colors.js`, `core/math.ts`, `effects/feedback.js`, `game/finish.js`, `game/state.js`, `hunter/actions.js`, `input/buffer.js`, `wyvern/brain.js`, `wyvern/skeleton.js` |
| [combat/rules.ts](../src/combat/rules.ts) | `HitZone`, `Sweep`, `selectTarget`, `levelOf`, `releaseLevel`, `partWear`, `hitContact`, `hitWeight`, `actualDamage`, `isHeavy` | `content/balance.ts`, `core/math.ts` |
| [combat/status.js](../src/combat/status.js) | `edge`, `modifyHit`, `avoid`, `afflict`, `tiers` | `combat/rules.ts`, `content/balance.ts`, `content/weapons.ts`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `hunter/actions.js`, `wyvern/brain.js` |
| [combat/weapons.js](../src/combat/weapons.js) | `unleash`, `special`, `startSlash`, `release`, `weaponStep` | `combat/bow.js`, `combat/damage.js`, `combat/rules.ts`, `content/weapons.ts`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `hunter/actions.js` |
| [combat/zones.js](../src/combat/zones.js) | `localPoint`, `zones` | `core/math.ts`, `game/state.js` |
| [content/balance.ts](../src/content/balance.ts) | `LEFT`, `RIGHT`, `MAX_HP`, `movement`, `charge`, `hitstop`, `weaponEdge`, `supplies`, `encounter`, `Zone`, `Breakable`, `multipliers`, `breakThreshold`, `toppleDuration` | — |
| [content/weapons.ts](../src/content/weapons.ts) | `WeaponDefinition`, `WeaponId`, `Swing`, `SwingId`, `ARMS`, `artSeconds`, `ART_RECOVERY`, `swings` | — |
| [core/canvas.js](../src/core/canvas.js) | `grad`, `save`, `path`, `end`, `c`, `line`, `oval`, `poly`, `halo`, `layer`, `$`, `GOLD`, `paint`, `rect`, `INK`, `WHITE`, `UI_FONT`, `icon`, `paths`, `canvas`, `label`, `main`, `setTarget` | `core/colors.js`, `core/math.ts` |
| [core/colors.js](../src/core/colors.js) | `INK`, `GOLD`, `WHITE` | — |
| [core/math.ts](../src/core/math.ts) | `Point`, `Keyframe`, `withRandom`, `max`, `TAU`, `PI`, `min`, `sin`, `floor`, `cos`, `clamp`, `smooth`, `mix`, `abs`, `seeded`, `rnd`, `pow`, `hinge`, `cycleAt`, `easeTo`, `rangeEase`, `angleMix`, `curve`, `gaitTrack`, `windowEase`, `seconds` | — |
| [core/viewport.js](../src/core/viewport.js) | `resize`, `cameraStep` | `core/canvas.js`, `core/math.ts`, `game/state.js` |
| [effects/draw.js](../src/effects/draw.js) | `drawScars`, `drawEffects`, `damageText` | `core/canvas.js`, `core/math.ts`, `game/state.js` |
| [effects/feedback.js](../src/effects/feedback.js) | `tell`, `focusShot`, `burst`, `notice`, `gust`, `ring`, `juice`, `crescent`, `number`, `slam`, `flutterLeaves`, `dust`, `scar`, `updateEffects`, `weatherStep` | `content/balance.ts`, `core/math.ts`, `game/state.js` |
| [effects/sprite-art.js](../src/effects/sprite-art.js) | `drawSprite`, `getSprite` | `core/canvas.js`, `effects/sprite-frames.js` |
| [effects/sprite-frames.js](../src/effects/sprite-frames.js) | `frameAt` | — |
| [effects/warnings.js](../src/effects/warnings.js) | `warnings` | `combat/zones.js`, `core/canvas.js`, `core/math.ts`, `effects/sprite-art.js`, `game/state.js`, `wyvern/controller.js`, `wyvern/patterns.ts` |
| [game/actors.ts](../src/game/actors.ts) | `createHunter`, `createWyvern` | `content/balance.ts`, `content/weapons.ts`, `wyvern/patterns.ts` |
| [game/browser-step.js](../src/game/browser-step.js) | `tickBrowser` | `core/canvas.js`, `core/viewport.js`, `game/simulation.js`, `game/state.js`, `input/buffer.js`, `online/client.js`, `ui/panels.js`, `ui/results.js`, `ui/wheel.js` |
| [game/encounter.js](../src/game/encounter.js) | `start` | `game/hunt.js`, `game/state.js`, `ui/guide.js`, `ui/hud.js`, `ui/panels.js`, `ui/wheel.js` |
| [game/finish.js](../src/game/finish.js) | `finish` | `effects/feedback.js`, `game/state.js`, `input/buffer.js`, `wyvern/brain.js` |
| [game/hunt.js](../src/game/hunt.js) | `resetHunt` | `effects/feedback.js`, `game/actors.ts`, `game/state.js`, `hunter/motion.js`, `input/buffer.js`, `wyvern/skeleton.js` |
| [game/loop.js](../src/game/loop.js) | `frame` | `core/canvas.js`, `core/math.ts`, `core/viewport.js`, `game/browser-step.js`, `game/state.js`, `online/client.js`, `scenes/battle.js`, `scenes/title.js` |
| [game/match.js](../src/game/match.js) | `createMatch`, `MATCH_STEP` | `core/math.ts`, `game/hunt.js`, `game/simulation.js`, `game/state.js`, `input/buffer.js`, `input/commands.js` |
| [game/party-match.js](../src/game/party-match.js) | `createPartyMatch`, `PARTY_LIMIT` | `core/math.ts`, `game/hunt.js`, `game/match.js`, `game/simulation.js`, `game/state.js`, `hunter/actions.js`, `input/buffer.js`, `input/commands.js`, `wyvern/skeleton.js` |
| [game/simulation.js](../src/game/simulation.js) | `tick` | `core/math.ts`, `effects/feedback.js`, `game/state.js`, `hunter/controller.js`, `hunter/motion.js`, `input/buffer.js`, `wyvern/controller.js`, `wyvern/skeleton.js` |
| [game/state.js](../src/game/state.js) | `session`, `viewport`, `controls`, `feedback`, `createControls`, `createMatchState`, `withMatchState`, `withHunter`, `hunterMember` | — |
| [hunter/actions.js](../src/hunter/actions.js) | `equip`, `spend`, `act`, `roll` | `content/weapons.ts`, `core/math.ts`, `effects/feedback.js`, `game/state.js` |
| [hunter/armor.js](../src/hunter/armor.js) | `kitLink`, `wear`, `forgeHunter` | `core/canvas.js` |
| [hunter/controller.js](../src/hunter/controller.js) | `hunterStep` | `combat/damage.js`, `combat/rules.ts`, `combat/weapons.js`, `content/balance.ts`, `core/colors.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `hunter/actions.js`, `hunter/equipment.js`, `hunter/sprint.js`, `input/buffer.js` |
| [hunter/draw.js](../src/hunter/draw.js) | `hunter`, `drawSprint` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `hunter/armor.js`, `hunter/motion.js`, `weapons/glow.js`, `wyvern/draw.js` |
| [hunter/equipment.js](../src/hunter/equipment.js) | `use`, `grip`, `utilities` | `combat/bow.js`, `combat/damage.js`, `combat/status.js`, `combat/weapons.js`, `combat/zones.js`, `content/balance.ts`, `core/colors.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `hunter/actions.js`, `wyvern/brain.js` |
| [hunter/motion.js](../src/hunter/motion.js) | `motionState`, `sampleHunter`, `animateHunter`, `poseFields` | `content/balance.ts`, `content/weapons.ts`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `hunter/sprint.js` |
| [hunter/sprint.js](../src/hunter/sprint.js) | `footfallFX`, `updateSprint` | `content/balance.ts`, `core/math.ts`, `effects/feedback.js`, `game/state.js` |
| [input/bindings.js](../src/input/bindings.js) | `bindInput` | `core/canvas.js`, `core/viewport.js`, `game/state.js`, `input/buffer.js`, `input/commands.js`, `online/client.js`, `ui/menus.js`, `ui/wheel.js` |
| [input/buffer.js](../src/input/buffer.js) | `closeWheel`, `clearInput`, `holdWheel`, `updateWheel`, `moveDir`, `primaryMoves` | `game/state.js` |
| [input/commands.js](../src/input/commands.js) | `press`, `release`, `itemCommands`, `selectWheelSlot`, `chooseWheelSlot` | `content/weapons.ts`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `hunter/actions.js`, `hunter/equipment.js`, `input/buffer.js` |
| [main.ts](../src/main.ts) | — | `content/weapons.ts`, `core/canvas.js`, `core/viewport.js`, `game/loop.js`, `hunter/armor.js`, `input/bindings.js`, `online/client.js`, `scenes/sprite-preview.js`, `ui/menus.js`, `ui/panels.js`, `ui/supplies.js`, `world/forest.js` |
| [online/client.js](../src/online/client.js) | `applyOnlineView`, `bindOnline`, `clearOnlineInput`, `leaveOnline`, `onlineHunt`, `onlineRoom`, `sendInput` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `hunter/motion.js`, `input/buffer.js`, `online/host-match.js`, `online/playback.js`, `online/prediction.js`, `online/room-wire.js`, `ui/panels.js`, `ui/results.js`, `wyvern/skeleton.js` |
| [online/host-match.js](../src/online/host-match.js) | `createHostMatch` | `game/match.js`, `game/party-match.js`, `online/room-wire.js` |
| [online/playback.js](../src/online/playback.js) | `createSnapshotPlayback` | `core/math.ts`, `game/match.js` |
| [online/prediction.js](../src/online/prediction.js) | `createHunterPrediction` | `content/balance.ts`, `core/math.ts`, `game/match.js`, `game/state.js`, `hunter/controller.js`, `input/buffer.js`, `input/commands.js`, `wyvern/skeleton.js` |
| [online/room-wire.js](../src/online/room-wire.js) | `heldBits`, `heldKeys`, `inputIdleMs`, `maxGuestWaitMs`, `roomAlphabet`, `roomPattern`, `validControls` | — |
| [scenes/battle.js](../src/scenes/battle.js) | `battle` | `combat/zones.js`, `content/balance.ts`, `core/canvas.js`, `core/math.ts`, `effects/draw.js`, `effects/warnings.js`, `game/state.js`, `hunter/draw.js`, `ui/hud.js`, `world/atmosphere.js`, `world/forest.js`, `world/objects.js`, `wyvern/draw.js` |
| [scenes/sprite-preview.js](../src/scenes/sprite-preview.js) | `startSpritePreview` | `core/canvas.js`, `core/viewport.js`, `effects/sprite-art.js`, `game/state.js` |
| [scenes/title.js](../src/scenes/title.js) | `titleScene` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `hunter/draw.js`, `world/atmosphere.js`, `world/forest.js`, `world/objects.js`, `wyvern/draw.js`, `wyvern/skeleton.js` |
| [ui/guide.js](../src/ui/guide.js) | `selectPage`, `pages`, `pageIndex` | `core/canvas.js` |
| [ui/hud.js](../src/ui/hud.js) | `drawHUD` | `combat/status.js`, `content/balance.ts`, `content/weapons.ts`, `core/canvas.js`, `core/math.ts`, `game/state.js`, `hunter/armor.js`, `input/buffer.js`, `ui/primitives.js`, `ui/radar.js`, `ui/supplies.js` |
| [ui/icons.js](../src/ui/icons.js) | `icons` | `content/weapons.ts`, `core/canvas.js`, `weapons/glow.js` |
| [ui/menus.js](../src/ui/menus.js) | `handleMenu`, `pause`, `bindMenus`, `syncMenu`, `menu` | `content/weapons.ts`, `core/canvas.js`, `game/encounter.js`, `game/state.js`, `input/buffer.js`, `online/client.js`, `ui/guide.js`, `ui/icons.js`, `ui/panels.js`, `ui/wheel.js` |
| [ui/panels.js](../src/ui/panels.js) | `panels` | `core/canvas.js`, `game/state.js` |
| [ui/primitives.js](../src/ui/primitives.js) | `gem`, `panelCanvas`, `hudText` | `core/canvas.js`, `core/math.ts` |
| [ui/radar.js](../src/ui/radar.js) | `sensorHud` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `ui/primitives.js` |
| [ui/results.js](../src/ui/results.js) | `result` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `ui/panels.js` |
| [ui/supplies.js](../src/ui/supplies.js) | `supplies`, `drawSupplyGlyphs` | `core/canvas.js`, `core/math.ts`, `ui/primitives.js` |
| [ui/wheel.js](../src/ui/wheel.js) | `pointWheel`, `syncWheel` | `combat/status.js`, `content/weapons.ts`, `core/canvas.js`, `core/math.ts`, `game/state.js`, `input/commands.js` |
| [weapons/glow.js](../src/weapons/glow.js) | `arrow`, `illustrate`, `accessory`, `drawArm`, `buckler` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `weapons/model.js` |
| [weapons/model.js](../src/weapons/model.js) | `greatCrystal`, `emberKatana`, `roseTalon`, `violetMaul`, `frostBow`, `azureSword`, `wardShield`, `saya`, `quiver`, `crystalArrow`, `smithy`, `enamel` | `core/canvas.js`, `core/math.ts` |
| [world/atmosphere.js](../src/world/atmosphere.js) | `sunForest`, `fallingPetals`, `vignette`, `embers`, `stream`, `projectedShadows`, `groundPulse` | `combat/zones.js`, `core/canvas.js`, `core/math.ts`, `game/state.js` |
| [world/forest.js](../src/world/forest.js) | `thicket`, `background`, `grass`, `banner`, `bones`, `makeWorld` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `world/atmosphere.js` |
| [world/hazards.js](../src/world/hazards.js) | `environmentHit` | `combat/damage.js`, `combat/zones.js`, `core/math.ts`, `effects/feedback.js`, `wyvern/brain.js` |
| [world/objects.js](../src/world/objects.js) | `foliageBorder`, `walls`, `showHazards`, `trapArt`, `extras` | `combat/bow.js`, `core/canvas.js`, `core/math.ts`, `game/state.js`, `hunter/equipment.js`, `ui/primitives.js`, `weapons/glow.js`, `world/forest.js` |
| [wyvern/brain.js](../src/wyvern/brain.js) | `topple`, `setMove`, `chooseMove`, `attack` | `content/balance.ts`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `wyvern/patterns.ts` |
| [wyvern/controller.js](../src/wyvern/controller.js) | `fireSpan`, `bossStep`, `diveLanding`, `chargeDistance` | `combat/bow.js`, `combat/damage.js`, `combat/zones.js`, `content/balance.ts`, `core/colors.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `world/hazards.js`, `wyvern/brain.js`, `wyvern/patterns.ts`, `wyvern/skeleton.js` |
| [wyvern/draw.js](../src/wyvern/draw.js) | `along`, `drawPartDebris`, `monster` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `wyvern/skeleton.js` |
| [wyvern/patterns.ts](../src/wyvern/patterns.ts) | `attacks`, `Attack`, `phases`, `FireRainTarget`, `Fireball`, `fireballPoint`, `PatternState`, `attackDuration`, `pickAttack` | `content/balance.ts`, `core/math.ts` |
| [wyvern/skeleton.js](../src/wyvern/skeleton.js) | `headScaleMounts`, `hornMounts`, `lostHeadScale`, `skeleton`, `headTransform` | `core/math.ts`, `game/state.js`, `wyvern/patterns.ts` |

## Máy chủ co-op

| Tệp | Tên export | Import nội bộ |
| --- | --- | --- |
| [api/ws.js](../api/ws.js) | `default` | `server/memory-store.js`, `server/redis-store.js`, `server/ws-server.js` |
| [relay/worker.js](../relay/worker.js) | `default`, `Room` | `src/content/weapons.ts`, `src/online/room-wire.js` |
| [server/memory-store.js](../server/memory-store.js) | `memoryStore` | — |
| [server/protocol.js](../server/protocol.js) | `message` | `src/content/weapons.ts` |
| [server/redis-store.js](../server/redis-store.js) | `redisStore` | — |
| [server/room-runner.js](../server/room-runner.js) | `runRoom` | `src/game/party-match.js` |
| [server/ws-server.js](../server/ws-server.js) | `createWsServer` | `server/protocol.js`, `server/room-runner.js` |

## Kiểm thử

- [tests/controls.test.mjs](../tests/controls.test.mjs)
  - `Input, steering, wheels, HUD, menus and results`
- [tests/coop-ws.test.mjs](../tests/coop-ws.test.mjs)
  - `WebSocket rooms enforce four seats, sync across instances and recover on reconnect and owner loss`
  - `Redis shares room authority and recovers a running match across gateways`
- [tests/exercise.test.mjs](../tests/exercise.test.mjs)
  - `Every weapon, art, wall slam and trap works in either direction`
- [tests/fuzz.test.mjs](../tests/fuzz.test.mjs)
  - `Twenty-four simulated fights conserve HP and finish with finite poses`
- [tests/gait.test.mjs](../tests/gait.test.mjs)
  - `Feet, landings, turns and motion at 30 to 144 Hz`
- [tests/headless-match.test.mjs](../tests/headless-match.test.mjs)
  - `A seeded hunt reaches results without a DOM and conserves damage`
  - `A headless hunt confirms the selected weapon on key release`
- [tests/host-match.test.mjs](../tests/host-match.test.mjs)
  - `Host input advances the local hunt without a relay or any guest packets`
  - `The host expires buffered movement, dodges and traps even when its simulation was stalled`
  - `Missing guest controls cancel a charged attack without firing it`
  - `A stable 425 ms relay path accepts timely actions but still drops a stalled burst`
- [tests/modules.test.mjs](../tests/modules.test.mjs)
  - `The runtime module graph is acyclic and ships without external modules`
- [tests/party.test.mjs](../tests/party.test.mjs)
  - `Four Hunters share hit zones, independent equipment and a server clock`
  - `An area hit affects every Hunter in range and a single knockout leaves the hunt active`
  - `A JSON checkpoint restores room state, input and random progress`
- [tests/playback.test.mjs](../tests/playback.test.mjs)
  - `Snapshot playback holds at the latest frame and eases forward after a packet gap`
  - `Snapshot playback stays within buffered frames and resyncs after the tab sleeps`
- [tests/prediction.test.mjs](../tests/prediction.test.mjs)
  - `Local movement and attacks animate before a delayed server acknowledgment`
  - `Acknowledgments retire replayed inputs and authoritative knockback wins immediately`
  - `The guest can start the trap animation locally while inventory stays authoritative`
  - `A delayed acknowledgment never pushes a grounded Hunter back against a held direction`
- [tests/rig-check.test.mjs](../tests/rig-check.test.mjs)
  - `Joint transforms stay finite across poses`
- [tests/rules.test.mjs](../tests/rules.test.mjs)
  - `Each weapon has its own action and independent inventory`
  - `Charge boundaries include full charge and late release`
  - `Aerial weak spots and explicit facing control the sweep`
  - `Part thresholds and lethal hits never double count damage`
  - `Armor contact mirrors with the attack direction and hit feedback tracks HP lost`
  - `Broken wings and tail disable their attacks, broken horns extend breath charge`
- [tests/sprites.test.mjs](../tests/sprites.test.mjs)
  - `The fire rain sprite imports reproducibly with ordered frames and timing`
  - `Sprite import rejects blank frames, opaque backgrounds and invalid PNG data`
- [tests/support/setup.mjs](../tests/support/setup.mjs) · `listeners`, `stack`, `count`, `prepareGame`
- [tests/support/surface.mjs](../tests/support/surface.mjs) · `listeners`, `count`, `stack`
- [tests/trial.test.mjs](../tests/trial.test.mjs)
  - `Fire rain locks its landing zones and only launched fireballs survive a stagger`
  - `Weak points, flash crash, sever, enrage and hunt results`

## Giao diện

Thứ tự import trực tiếp trong [styles/main.css](../src/styles/main.css)

1. [styles/base.css](../src/styles/base.css)
1. [styles/title.css](../src/styles/title.css)
1. [styles/layout.css](../src/styles/layout.css)
1. [styles/theme.css](../src/styles/theme.css)
1. [styles/combat.css](../src/styles/combat.css)
1. [styles/toolbar.css](../src/styles/toolbar.css)
1. [styles/guide.css](../src/styles/guide.css)
1. [styles/wheel.css](../src/styles/wheel.css)
1. [styles/results.css](../src/styles/results.css)
1. [styles/weapons.css](../src/styles/weapons.css)
1. [styles/coop.css](../src/styles/coop.css)

ID trong [index.html](../index.html) theo thứ tự xuất hiện

`scene`, `pic-hook`, `pic-trap`, `pic-art`, `pic-potion`, `pic-left`, `pic-right`, `title`, `crest`, `great`, `long`, `dual`, `hammer`, `bow`, `shield`, `chosen`, `prev`, `weaponName`, `next`, `arch`, `start`, `coopPanel`, `coopCreate`, `coopCode`, `coopJoin`, `coopStart`, `coopInvite`, `coopCancel`, `coopStatus`, `coopLive`, `hud`, `gear`, `clock`, `sensor`, `items`, `actions`, `mainHit`, `altHit`, `art`, `artName`, `artTime`, `artLine`, `hook`, `trap`, `itemKey`, `weaponKey`, `tip`, `shade`, `wheel`, `dial`, `itemSlots`, `flashGlyph`, `stoneGlyph`, `weaponSlots`, `wheelCenter`, `wheelMode`, `wheelName`, `wheelInfo`, `edges`, `help`, `controls`, `place`, `manual`, `closeGuide`, `guideTop`, `guideTabs`, `prevPage`, `nextPage`, `basics`, `moves`, `tips`, `resumeHunt`, `resume`, `leave`, `result`, `verdict`, `rank`, `stats`, `huntDuration`, `partCount`, `tailBadge`, `damageTotal`, `breakdown`, `dodges`, `mounts`, `menu`, `again`, `metal`, `plume`, `horn`, `wingPair`

## Tệp đầu vào

Mỗi dòng dùng 12 ký tự đầu của SHA-256 để dò thay đổi, có chuẩn hóa xuống dòng cho tệp văn bản. Chỉ quét định dạng đã khai báo ở `src/`, `server/`, `api/`, `relay/`, `tests/`, `tools/` và tệp cấu hình gốc đã chọn. Bỏ qua `docs/`, `node_modules/`, `dist/` và `dist-offline/`. Không đặt dữ liệu riêng tư trong các tệp nguồn được quét.

<details>
<summary>126 tệp được theo dõi</summary>

```text
74300832f098  .gitignore
68ca3fba3b7e  .nvmrc
d2e1eb67d57d  .prettierrc.json
6699fb772eff  api/ws.js
a0ffd704a8df  index.html
dc62c99dff33  package-lock.json
5abbb6b12852  package.json
6eef742fc88c  relay/worker.js
940b1eb1b3cf  relay/wrangler.jsonc
cfa58aa859c3  server/memory-store.js
63ab571e8a44  server/protocol.js
ca28df390160  server/redis-store.js
7704603f11a2  server/room-runner.js
2c9340237683  server/ws-server.js
65ca17f235e1  src/assets/fonts/OFL-Google-Sans.txt
192bfdaf7a30  src/assets/fonts/OFL.txt
8669030c3921  src/assets/fonts/cherry-bomb-one.woff
6dc293df4966  src/assets/fonts/google-sans-italic.woff2
70ed13275972  src/assets/fonts/google-sans-normal.woff2
bca7a83e0a02  src/assets/sprite-source/fire-rain-fireball.json
f350fc333dca  src/assets/sprite-source/fire-rain-fireball.png
c3cf8a132bc4  src/assets/sprites/fire-rain-fireball.sprite.js
20b9563c9ba7  src/combat/bow.js
9be8e10a8c19  src/combat/damage.js
788d141874c7  src/combat/rules.ts
2c3b08708fa5  src/combat/status.js
c36a71a65760  src/combat/weapons.js
83e7ce49f439  src/combat/zones.js
19908febb64b  src/content/balance.ts
8ed7b8b09018  src/content/weapons.ts
b9d913c5b719  src/core/canvas.js
c92a624837e2  src/core/colors.js
0ac7c3bf9204  src/core/math.ts
13b9f212ede0  src/core/viewport.js
e7899da682da  src/effects/draw.js
3d32b76f307e  src/effects/feedback.js
33ed91d36809  src/effects/sprite-art.js
c344d3cd37c8  src/effects/sprite-frames.js
0aa661898690  src/effects/warnings.js
d1d288790e1d  src/game/actors.ts
1af7edf07c86  src/game/browser-step.js
f0d83a3e5157  src/game/encounter.js
28cbcbc5dec8  src/game/finish.js
c73100466329  src/game/hunt.js
3360aa2f8e91  src/game/loop.js
903b7eb839e4  src/game/match.js
30797aff99bd  src/game/party-match.js
5d51c089cf72  src/game/simulation.js
d5f6c6561cd0  src/game/state.js
583a3d42e598  src/hunter/actions.js
0055a56b07ee  src/hunter/armor.js
fab2d6c09f23  src/hunter/controller.js
ee2bd1d95396  src/hunter/draw.js
780a3b033c1c  src/hunter/equipment.js
d2fbc1bf0ad4  src/hunter/motion.js
7f31e2e3d5f4  src/hunter/sprint.js
e2d10598c2bc  src/input/bindings.js
aa1874c93287  src/input/buffer.js
87d1271e5d77  src/input/commands.js
3f6aab12f84b  src/main.ts
66b0e68d0a3b  src/online/client.js
ca71d7cd6272  src/online/host-match.js
75335ebacb0e  src/online/playback.js
e6694089e64b  src/online/prediction.js
df06c76bd215  src/online/room-wire.js
411477c51f28  src/scenes/battle.js
76b06096e6ab  src/scenes/sprite-preview.js
eb0cb591ef85  src/scenes/title.js
fce837f77340  src/styles/base.css
aaabc614c64a  src/styles/combat.css
0fc151d09dfe  src/styles/coop.css
fbf5948b7cdb  src/styles/guide.css
34ed5c2bfeb2  src/styles/layout.css
8d56317accf8  src/styles/main.css
cffb92d1d792  src/styles/results.css
29981a3a5a01  src/styles/theme.css
082b6fa33917  src/styles/title.css
8fc30bb48b29  src/styles/toolbar.css
65b89467c5ea  src/styles/weapons.css
9b5bde0b936d  src/styles/wheel.css
4e47b4ce0b26  src/ui/guide.js
708f46c4bf9d  src/ui/hud.js
fdc036556954  src/ui/icons.js
eafef868d949  src/ui/menus.js
94f6e8da3c4b  src/ui/panels.js
d12f1070a55d  src/ui/primitives.js
7c23b1430423  src/ui/radar.js
737c73fa53c2  src/ui/results.js
b971eef48329  src/ui/supplies.js
4c58ebc93858  src/ui/wheel.js
b5e62ebe1267  src/weapons/glow.js
8e82125e1120  src/weapons/model.js
a25be3644045  src/world/atmosphere.js
18b5861c64d1  src/world/forest.js
ff8c08dcd5c3  src/world/hazards.js
f0ba025d07e5  src/world/objects.js
9d5381a4d629  src/wyvern/brain.js
0727616c9b3c  src/wyvern/controller.js
bef227a7c925  src/wyvern/draw.js
e3d9f41662cd  src/wyvern/patterns.ts
db3d5bf23066  src/wyvern/skeleton.js
86197dbbf115  tests/controls.test.mjs
f1290f4f2aef  tests/coop-ws.test.mjs
f5e4d71feea1  tests/exercise.test.mjs
a623b66563b8  tests/fuzz.test.mjs
3dd4d43c17b3  tests/gait.test.mjs
bc15fce397f2  tests/headless-match.test.mjs
d9959d1aab17  tests/host-match.test.mjs
1f100ae6b001  tests/modules.test.mjs
0627b548474e  tests/party.test.mjs
cf16440f9dcf  tests/playback.test.mjs
e506b21c13c2  tests/prediction.test.mjs
62c9942bf682  tests/rig-check.test.mjs
03de03092ad6  tests/rules.test.mjs
8b7a4573c293  tests/sprites.test.mjs
bd59e2b71258  tests/support/setup.mjs
8fe82b185264  tests/support/surface.mjs
f7d8d33de890  tests/trial.test.mjs
a649aebab49d  tools/code-map.mjs
5cf20635dbb5  tools/dev-coop.mjs
efb062f3ff83  tools/import-sprite.mjs
79da4071159a  tools/offline.mjs
a95e70b0809b  tsconfig.browser.json
d75fdeef58b1  tsconfig.json
39198f6d38f8  vercel.json
4289d9c18529  vite.config.ts
```

</details>
