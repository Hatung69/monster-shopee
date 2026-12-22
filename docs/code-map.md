# Chỉ mục mã nguồn Monster Shopee

Tạo bằng `npm run context:update`. Dùng `npm run context:check` để phát hiện tệp đã đổi. Xem [kiến trúc](architecture.md) để hiểu luồng chạy.

Các đường dẫn rút gọn trong bảng game tính từ `src/`. Bảng liệt kê import nội bộ trực tiếp, kể cả kiểu và re-export. Tìm tên đường dẫn để xem nơi dùng. Chỉ mục không suy luận hành vi hoặc thứ tự gọi hàm.

## Game

| Tệp | Tên export | Import nội bộ |
| --- | --- | --- |
| [assets/sprites/fire-rain-fireball.sprite.js](../src/assets/sprites/fire-rain-fireball.sprite.js) | `sprite`, `atlasUrl` | — |
| [bosses/actions.js](../src/bosses/actions.js) | `registerActions`, `bossActions`, `checkBehavior`, `bossStep` | `bosses/behavior.js`, `bosses/controller.js`, `wyvern/controller.js` |
| [bosses/behavior.js](../src/bosses/behavior.js) | `registerActions`, `bossActions`, `battleReactions`, `checkBehavior` | `core/handlers.js`, `game/state.js` |
| [bosses/controller.js](../src/bosses/controller.js) | `updateBoss`, `hitHunters` | `bosses/moves.js`, `bosses/registry.js`, `combat/bow.js`, `combat/buildup.js`, `combat/damage.js`, `combat/zones.js`, `core/colors.js`, `core/math.ts`, `effects/feedback.js`, `game/finish.js`, `game/state.js`, `world/shared/hazards.js` |
| [bosses/dummy-art.js](../src/bosses/dummy-art.js) | `drawDummy` | `bosses/dummy-impact.js`, `content/training.ts`, `core/canvas.js`, `core/math.ts`, `world/village/art.js` |
| [bosses/dummy-impact.js](../src/bosses/dummy-impact.js) | `drawWarning`, `drawImpact` | `core/canvas.js`, `core/math.ts`, `game/state.js` |
| [bosses/dummy.js](../src/bosses/dummy.js) | `dummy` | `game/boss-state.ts`, `game/state.js` |
| [bosses/moves.js](../src/bosses/moves.js) | `topple`, `setMove` | `bosses/registry.js`, `effects/feedback.js`, `game/state.js` |
| [bosses/patterns.js](../src/bosses/patterns.js) | `attackPatterns` | `bosses/registry.js`, `content/core/registry.ts`, `core/handlers.js`, `core/math.ts`, `game/state.js` |
| [bosses/phases.js](../src/bosses/phases.js) | `choosePhase` | `bosses/moves.js`, `content/phase-rules.ts`, `effects/feedback.js` |
| [bosses/point.js](../src/bosses/point.js) | `localPoint` | `game/state.js` |
| [bosses/registry.js](../src/bosses/registry.js) | `registerModel`, `bossModel`, `rebuildRig`, `checkModel` | `bosses/dummy.js`, `core/handlers.js`, `game/state.js`, `wyvern/anatomy.js` |
| [bosses/targeting.js](../src/bosses/targeting.js) | `chooseTarget` | — |
| [bosses/views.js](../src/bosses/views.js) | `registerView`, `bossView` | `core/handlers.js`, `game/state.js`, `wyvern/view.js` |
| [combat/attributes.ts](../src/combat/attributes.ts) | `equippedStats`, `mitigatedDamage`, `affinityFactor`, `incomingDamage`, `statusFactor`, `weakPoint`, `elementDamage` | `content/attributes.ts`, `content/elements.ts`, `content/encounter-types.ts`, `content/weapons/equipment.ts` |
| [combat/bow.js](../src/combat/bow.js) | `shoot`, `bowTarget`, `bowSight`, `bowReady`, `pointBow`, `arrowHits`, `projectiles` | `combat/damage.js`, `combat/ranged.js`, `combat/zones.js`, `content/weapons.ts`, `core/math.ts`, `game/state.js` |
| [combat/buildup.js](../src/combat/buildup.js) | `applyBuildup`, `tickConditions`, `periodicTicks`, `resistedDuration` | `bosses/moves.js`, `combat/attributes.ts`, `content/armory.ts`, `content/attributes.ts`, `content/weapons.ts`, `core/math.ts`, `effects/feedback.js`, `game/diagnostics.ts`, `game/state.js` |
| [combat/damage.js](../src/combat/damage.js) | `damage`, `strike`, `hurt`, `golfClash` | `bosses/behavior.js`, `bosses/registry.js`, `combat/attributes.ts`, `combat/parts.js`, `combat/rules.ts`, `combat/status.js`, `combat/zones.js`, `content/armory.ts`, `content/balance.ts`, `content/hunter-actions.ts`, `content/training.ts`, `content/weapons.ts`, `core/colors.js`, `core/math.ts`, `effects/feedback.js`, `game/diagnostics.ts`, `game/finish.js`, `game/state.js`, `hunter/actions.js`, `hunter/motion.js`, `input/buffer.js` |
| [combat/meteor.js](../src/combat/meteor.js) | `rockProfiles`, `rockFrame`, `rockContact` | `content/weapons.ts`, `core/math.ts` |
| [combat/parts.js](../src/combat/parts.js) | `woundPart`, `damagePart`, `staggerOnHit` | `bosses/behavior.js`, `bosses/moves.js`, `bosses/registry.js`, `combat/rules.ts`, `content/balance.ts`, `core/colors.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js` |
| [combat/ranged.js](../src/combat/ranged.js) | `aimRay`, `rayEntry`, `rayInterval`, `pierceCuts` | — |
| [combat/rules.ts](../src/combat/rules.ts) | `HitZone`, `Sweep`, `selectTarget`, `levelOf`, `releaseLevel`, `chargeDamageReduction`, `partWear`, `hitContact`, `hitWeight`, `actualDamage`, `isHeavy` | `content/balance.ts`, `content/weapons.ts`, `core/math.ts` |
| [combat/status.js](../src/combat/status.js) | `resolveHit`, `edge`, `modifyHit`, `avoid`, `afflict`, `tiers` | `combat/attributes.ts`, `combat/buildup.js`, `combat/parts.js`, `combat/rules.ts`, `content/armory.ts`, `content/attributes.ts`, `content/balance.ts`, `content/weapons.ts`, `content/weapons/equipment.ts`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `hunter/actions.js` |
| [combat/weapons.js](../src/combat/weapons.js) | `unleash`, `special`, `startSlash`, `release`, `weaponStep`, `stepEruptions` | `bosses/registry.js`, `combat/bow.js`, `combat/damage.js`, `combat/meteor.js`, `combat/rules.ts`, `combat/zones.js`, `content/balance.ts`, `content/training.ts`, `content/weapons.ts`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `hunter/actions.js`, `hunter/motion.js` |
| [combat/zones.js](../src/combat/zones.js) | `localPoint`, `zones`, `zoneFor`, `checkZones` | `bosses/point.js`, `bosses/registry.js`, `game/state.js` |
| [content/armor.ts](../src/content/armor.ts) | `armorSlots`, `ArmorDefinition`, `ArmorSet`, `armorSets`, `armorPieces`, `progression` | `content/attributes.ts` |
| [content/armory.ts](../src/content/armory.ts) | `weaponTypes`, `WeaponCard`, `createArmory`, `armory`, `weaponCard`, `weapons` | `content/core/registry.ts`, `content/core/validation.ts`, `content/weapons.ts`, `content/weapons/equipment.ts` |
| [content/attributes.ts](../src/content/attributes.ts) | `StatBonus`, `EquipmentSkill`, `ArmorPiece`, `equipmentSkills`, `combatTuning`, `extraConditions` | `content/core/registry.ts`, `content/elements.ts`, `content/weapons.ts` |
| [content/balance.ts](../src/content/balance.ts) | `LEFT`, `RIGHT`, `MAX_HP`, `movement`, `faintDuration`, `charge`, `hitstop`, `weaponEdge`, `supplies`, `encounter`, `multipliers`, `breakThreshold`, `toppleDuration`, `Zone`, `Breakable`, `hunterConditions` | `content/cindercrest.ts`, `content/encounters.ts`, `content/items/index.ts`, `content/weapons/equipment.ts` |
| [content/catalog.ts](../src/content/catalog.ts) | `catalog` | `content/armor.ts`, `content/armory.ts`, `content/attributes.ts`, `content/core/registry.ts`, `content/core/validation.ts`, `content/encounters.ts`, `content/items/index.ts`, `content/quests/definitions.ts`, `content/recipes/definitions.ts`, `content/rewards/definitions.ts` |
| [content/cindercrest.ts](../src/content/cindercrest.ts) | `*` | `content/monsters/cindercrest-wyvern/definition.ts`, `content/monsters/cindercrest-wyvern/parts.ts` |
| [content/core/registry.ts](../src/content/core/registry.ts) | `freezeData`, `Registry`, `assertId`, `registry` | — |
| [content/core/validation.ts](../src/content/core/validation.ts) | `Content`, `validateWeapon`, `validateMonster`, `validateMap`, `validateContent` | `content/armor.ts`, `content/attributes.ts`, `content/core/registry.ts`, `content/elements.ts`, `content/encounter-types.ts`, `content/items/definitions.ts`, `content/phase-rules.ts`, `content/quests/definitions.ts`, `content/recipes/definitions.ts`, `content/rewards/definitions.ts`, `content/weapons/equipment.ts` |
| [content/elements.ts](../src/content/elements.ts) | `ElementId`, `elements`, `StatusId`, `statuses`, `ailmentStatus`, `StatusResistances`, `Protection`, `Resistances` | `content/core/registry.ts` |
| [content/encounter-types.ts](../src/content/encounter-types.ts) | `PhaseRules`, `AttackRule`, `BossProfile`, `ArenaProfile` | `content/elements.ts` |
| [content/encounters.ts](../src/content/encounters.ts) | `BossProfile`, `ArenaProfile`, `monsters`, `maps`, `encounterIds`, `defaultEncounterId`, `registerEncounter`, `huntPairs`, `getEncounter` | `content/cindercrest.ts`, `content/core/registry.ts`, `content/core/validation.ts`, `content/encounter-types.ts`, `content/verdant.ts` |
| [content/hunter-actions.ts](../src/content/hunter-actions.ts) | `hunterAction` | — |
| [content/items/definitions.ts](../src/content/items/definitions.ts) | `ShopCategory`, `UseEffect`, `Material`, `Usable`, `Item`, `potion`, `flashPod`, `trap`, `stone`, `recoat`, `fieldItems`, `materials`, `itemDefinitions` | — |
| [content/items/index.ts](../src/content/items/index.ts) | `items`, `fieldPouch`, `supplies`, `quickItems`, `quickItem`, `startingGold`, `provisionIds` | `content/core/registry.ts`, `content/items/definitions.ts` |
| [content/maps/falling-objects.ts](../src/content/maps/falling-objects.ts) | `fallTiming`, `fallDefaults` | — |
| [content/maps/verdant-hollow.ts](../src/content/maps/verdant-hollow.ts) | `verdant` | — |
| [content/monsters/cindercrest-wyvern/attacks.ts](../src/content/monsters/cindercrest-wyvern/attacks.ts) | `attacks`, `Attack`, `phases` | — |
| [content/monsters/cindercrest-wyvern/definition.ts](../src/content/monsters/cindercrest-wyvern/definition.ts) | `encounter`, `cindercrest` | `content/encounter-types.ts`, `content/monsters/cindercrest-wyvern/parts.ts`, `content/monsters/conditions.ts` |
| [content/monsters/cindercrest-wyvern/parts.ts](../src/content/monsters/cindercrest-wyvern/parts.ts) | `Zone`, `Breakable`, `multipliers`, `breakThreshold`, `toppleDuration` | — |
| [content/monsters/conditions.ts](../src/content/monsters/conditions.ts) | `monsterConditions` | — |
| [content/phase-rules.ts](../src/content/phase-rules.ts) | `defaultPhases`, `phaseRules` | `content/encounter-types.ts` |
| [content/quests/definitions.ts](../src/content/quests/definitions.ts) | `Quest`, `questDefinitions` | `content/cindercrest.ts` |
| [content/recipes/definitions.ts](../src/content/recipes/definitions.ts) | `Recipe`, `recipeDefinitions` | `content/armor.ts` |
| [content/rewards/definitions.ts](../src/content/rewards/definitions.ts) | `Drop`, `RewardTable`, `rewardDefinitions` | — |
| [content/training.ts](../src/content/training.ts) | `trainingArea`, `returnGate`, `drill` | `content/encounter-types.ts`, `content/monsters/conditions.ts` |
| [content/verdant.ts](../src/content/verdant.ts) | `verdant` | `content/maps/verdant-hollow.ts` |
| [content/village.ts](../src/content/village.ts) | `villageMap`, `stations`, `Station` | — |
| [content/weapons.ts](../src/content/weapons.ts) | `WeaponDefinition`, `WeaponId`, `Swing`, `SwingId`, `bow`, `ARMS`, `artSeconds`, `ART_RECOVERY`, `chargeBlade`, `dualBlades`, `greatSword`, `hammer`, `longSword`, `swings` | `content/weapons/bow.ts`, `content/weapons/charge-blade.ts`, `content/weapons/dual-blades.ts`, `content/weapons/great-sword.ts`, `content/weapons/hammer.ts`, `content/weapons/long-sword.ts` |
| [content/weapons/bow.ts](../src/content/weapons/bow.ts) | `bow` | — |
| [content/weapons/charge-blade.ts](../src/content/weapons/charge-blade.ts) | `chargeBlade` | — |
| [content/weapons/dual-blades.ts](../src/content/weapons/dual-blades.ts) | `dualBlades` | — |
| [content/weapons/equipment.ts](../src/content/weapons/equipment.ts) | `WeaponStats`, `Appearance`, `WeaponVariant`, `OwnedWeapon`, `baseStats`, `equipmentPower`, `variants`, `starterEffects`, `WeaponCard` | `content/elements.ts`, `content/weapons.ts` |
| [content/weapons/great-sword.ts](../src/content/weapons/great-sword.ts) | `greatSwordAura`, `greatSword` | — |
| [content/weapons/hammer.ts](../src/content/weapons/hammer.ts) | `hammer` | — |
| [content/weapons/long-sword.ts](../src/content/weapons/long-sword.ts) | `longSword` | — |
| [core/canvas.js](../src/core/canvas.js) | `DISPLAY_FONT`, `grad`, `save`, `path`, `end`, `c`, `line`, `oval`, `poly`, `halo`, `layer`, `$`, `GOLD`, `paint`, `rect`, `INK`, `WHITE`, `UI_FONT`, `icon`, `paths`, `canvas`, `label`, `main`, `setTarget`, `along` | `core/colors.js`, `core/math.ts` |
| [core/colors.js](../src/core/colors.js) | `INK`, `GOLD`, `WHITE`, `PARTY_COLORS` | — |
| [core/handlers.js](../src/core/handlers.js) | `handlers`, `requireHooks` | `content/core/registry.ts` |
| [core/math.ts](../src/core/math.ts) | `Point`, `Keyframe`, `withRandom`, `max`, `TAU`, `PI`, `min`, `sin`, `floor`, `cos`, `clamp`, `smooth`, `mix`, `abs`, `seeded`, `rnd`, `pow`, `hinge`, `cycleAt`, `easeTo`, `rangeEase`, `angleMix`, `curve`, `gaitTrack`, `windowEase`, `seconds` | — |
| [core/viewport.js](../src/core/viewport.js) | `resize`, `cameraStep`, `battleTransform` | `core/canvas.js`, `core/math.ts`, `game/state.js` |
| [effects/arrows.js](../src/effects/arrows.js) | `drawBolt`, `drawBowCharge`, `drawBowIntake`, `drawBowEffect`, `intakeSample` | `content/weapons.ts`, `core/canvas.js`, `core/math.ts`, `effects/charge.js`, `effects/dragon.js`, `game/state.js`, `weapons/glow.js` |
| [effects/bow.js](../src/effects/bow.js) | `drawBowAim` | `combat/bow.js`, `combat/ranged.js`, `content/weapons.ts`, `core/canvas.js`, `core/math.ts`, `game/state.js` |
| [effects/charge.js](../src/effects/charge.js) | `drawInflow`, `energyRing`, `starburst` | `core/canvas.js`, `core/math.ts`, `game/state.js` |
| [effects/chargeblade.js](../src/effects/chargeblade.js) | `drawChargeBladeAura`, `drawChargeBladeEffect` | `content/weapons.ts`, `core/canvas.js`, `core/math.ts`, `game/state.js` |
| [effects/conditions.js](../src/effects/conditions.js) | `arcChain`, `sparks`, `hunterConditions` | `core/canvas.js`, `core/math.ts`, `game/state.js` |
| [effects/dragon.js](../src/effects/dragon.js) | `dragonCoils` | `content/weapons.ts`, `core/canvas.js`, `core/math.ts`, `game/state.js` |
| [effects/draw.js](../src/effects/draw.js) | `drawScars`, `drawEffects`, `damageText` | `core/canvas.js`, `core/math.ts`, `effects/arrows.js`, `effects/chargeblade.js`, `effects/dualblades.js`, `effects/greatsword.js`, `effects/hammer.js`, `effects/longsword.js`, `game/state.js`, `wyvern/skill-art.js` |
| [effects/dualblades.js](../src/effects/dualblades.js) | `drawDemonPhantom`, `drawDualBladesAura`, `drawDualBladesEffect` | `content/weapons.ts`, `core/canvas.js`, `core/math.ts`, `game/state.js` |
| [effects/feedback.js](../src/effects/feedback.js) | `terrainImpact`, `tell`, `focusShot`, `burst`, `notice`, `gust`, `ring`, `juice`, `crescent`, `spiritEffect`, `dualEffect`, `chargeBladeEffect`, `number`, `slam`, `greatSwordImpact`, `greatSwordPlunge`, `mountImpact`, `hammerImpact`, `flutterLeaves`, `dust`, `scar`, `weaponScar`, `updateEffects`, `weatherStep` | `content/weapons.ts`, `core/math.ts`, `game/state.js` |
| [effects/greatsword.js](../src/effects/greatsword.js) | `drawCharge`, `drawChargeImpact`, `drawGreatSwordPlunge`, `drawGreatSwordPlungeRibbon`, `drawJudgmentCharge`, `drawSlashRibbon`, `drawJudgmentRibbon`, `drawJudgmentWake` | `content/balance.ts`, `content/weapons.ts`, `core/canvas.js`, `core/math.ts`, `effects/charge.js`, `game/state.js` |
| [effects/hammer.js](../src/effects/hammer.js) | `drawHammer`, `drawHammerImpact`, `drawHammerTerrain` | `combat/meteor.js`, `content/weapons.ts`, `core/canvas.js`, `core/math.ts`, `game/state.js` |
| [effects/hunter-extras.js](../src/effects/hunter-extras.js) | `drawHunterExtras` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `hunter/equipment.js` |
| [effects/longsword.js](../src/effects/longsword.js) | `drawSpiritEffect`, `drawLongSwordTrail`, `drawIaiScreenCut` | `content/weapons.ts`, `core/canvas.js`, `core/math.ts`, `game/state.js` |
| [effects/sprite-art.js](../src/effects/sprite-art.js) | `drawSprite`, `getSprite` | `core/canvas.js`, `effects/sprite-frames.js` |
| [effects/sprite-frames.js](../src/effects/sprite-frames.js) | `frameAt` | — |
| [effects/warnings.js](../src/effects/warnings.js) | `warnings` | `combat/zones.js`, `core/canvas.js`, `core/math.ts`, `effects/sprite-art.js`, `game/state.js`, `wyvern/contact.js`, `wyvern/controller.js`, `wyvern/flames.js`, `wyvern/patterns.ts`, `wyvern/skill-art.js` |
| [game/actors.ts](../src/game/actors.ts) | `createBossState`, `createWyvern`, `createHunter` | `content/balance.ts`, `content/encounters.ts`, `content/hunter-actions.ts`, `content/weapons.ts`, `game/boss-state.ts`, `game/profile.ts`, `wyvern/actor.ts` |
| [game/arena.js](../src/game/arena.js) | `registerLandscape`, `arenaView`, `prepareArena` | `core/canvas.js`, `core/handlers.js`, `game/state.js`, `world/arenas/training/training.js`, `world/arenas/verdant/verdant.js` |
| [game/boss-state.ts](../src/game/boss-state.ts) | `createBossState` | `content/encounters.ts` |
| [game/browser-step.js](../src/game/browser-step.js) | `tickBrowser` | `core/canvas.js`, `core/viewport.js`, `game/simulation.js`, `game/solo.ts`, `game/state.js`, `game/village.js`, `input/buffer.js`, `input/pointer.js`, `online/client.js`, `ui/panels.js`, `ui/results.js`, `ui/village.js`, `ui/wheel.js` |
| [game/check-geometry.js](../src/game/check-geometry.js) | `checkGeometry` | `bosses/registry.js`, `combat/parts.js`, `combat/zones.js`, `game/hunt.js`, `game/state.js` |
| [game/content-check.js](../src/game/content-check.js) | `checkBindings` | `bosses/actions.js`, `bosses/registry.js`, `bosses/views.js`, `content/catalog.ts`, `content/core/validation.ts`, `content/items/index.ts`, `content/training.ts`, `core/handlers.js`, `game/arena.js`, `hunter/field-items.js`, `weapons/appearance.js`, `world/shared/environment-view.js`, `world/shared/hazards.js` |
| [game/diagnostics.ts](../src/game/diagnostics.ts) | `DamageRecord`, `CombatDiagnostics`, `createDiagnostics`, `recordDamage`, `recordDamageTaken`, `tickDiagnostics`, `combatDps`, `trainingDps`, `summarizeDiagnostics` | — |
| [game/encounter.js](../src/game/encounter.js) | `startTraining`, `start`, `startPrepared`, `clearEncounter` | `content/weapons.ts`, `game/arena.js`, `game/hunt.js`, `game/profile.ts`, `game/solo.ts`, `game/state.js`, `ui/hud.js`, `ui/panels.js`, `ui/wheel.js` |
| [game/finish.js](../src/game/finish.js) | `finish` | `bosses/moves.js`, `bosses/registry.js`, `content/hunter-actions.ts`, `effects/feedback.js`, `game/quests.ts`, `game/solo.ts`, `game/state.js`, `hunter/actions.js`, `input/buffer.js` |
| [game/gear.ts](../src/game/gear.ts) | `GearState`, `validSlot`, `armorSetup`, `gearChange`, `hunterRank`, `masteryLevel` | `content/armor.ts`, `content/catalog.ts`, `content/weapons.ts` |
| [game/hunt.js](../src/game/hunt.js) | `resetHunt` | `bosses/actions.js`, `bosses/registry.js`, `combat/zones.js`, `content/encounters.ts`, `content/items/index.ts`, `content/training.ts`, `game/actors.ts`, `game/state.js`, `hunter/motion.js`, `world/shared/hazards.js` |
| [game/inventory.ts](../src/game/inventory.ts) | `Transaction`, `maxBuyQuantity`, `maxSellQuantity`, `previewTransaction`, `questRewards`, `settleInventory` | `content/catalog.ts`, `content/items/index.ts`, `game/gear.ts`, `game/profile.ts` |
| [game/loop.js](../src/game/loop.js) | `frame`, `resetQualityMonitor`, `syncQualityStatus`, `updateQuality` | `core/canvas.js`, `core/math.ts`, `core/viewport.js`, `game/browser-step.js`, `game/state.js`, `online/client.js`, `scenes/battle.js`, `scenes/title.js`, `scenes/village.js` |
| [game/match.js](../src/game/match.js) | `createMatch`, `MATCH_STEP` | `core/math.ts`, `game/hunt.js`, `game/simulation.js`, `game/state.js`, `input/buffer.js`, `input/commands.js` |
| [game/party-match.js](../src/game/party-match.js) | `createPartyMatch`, `PARTY_LIMIT` | `bosses/registry.js`, `combat/zones.js`, `core/math.ts`, `game/hunt.js`, `game/match.js`, `game/simulation.js`, `game/state.js`, `input/buffer.js`, `input/commands.js` |
| [game/profile.ts](../src/game/profile.ts) | `HunterProfile`, `createHunterProfile`, `equipWeapon`, `equippedWeapon`, `Provisions`, `prepareHunt`, `HuntPlan`, `prepareQuest` | `combat/attributes.ts`, `content/armory.ts`, `content/balance.ts`, `content/catalog.ts`, `content/encounters.ts`, `content/items/index.ts`, `content/weapons.ts`, `game/gear.ts`, `game/quests.ts` |
| [game/quests.ts](../src/game/quests.ts) | `unlocked`, `questFailure` | `content/quests/definitions.ts` |
| [game/save.ts](../src/game/save.ts) | `LocalStorageProvider`, `saveKey`, `openSave`, `decodeProfile`, `saveVersion`, `SaveProvider` | `game/save/local-storage.ts`, `game/save/migrations.ts`, `game/save/provider.ts`, `game/save/save-service.ts` |
| [game/save/local-storage.ts](../src/game/save/local-storage.ts) | `saveKey`, `LocalStorageProvider` | `game/save/provider.ts` |
| [game/save/migrations.ts](../src/game/save/migrations.ts) | `saveVersion`, `FutureSave`, `decodeSave`, `decodeProfile` | `game/save/validation.ts` |
| [game/save/provider.ts](../src/game/save/provider.ts) | `SaveProvider`, `SaveConflict` | — |
| [game/save/save-service.ts](../src/game/save/save-service.ts) | `openSave` | `game/profile.ts`, `game/save/migrations.ts`, `game/save/provider.ts`, `game/save/validation.ts` |
| [game/save/validation.ts](../src/game/save/validation.ts) | `validateProfile` | `content/catalog.ts`, `content/weapons.ts`, `game/gear.ts`, `game/profile.ts` |
| [game/settings.ts](../src/game/settings.ts) | `GraphicsQuality`, `graphicsKey`, `isGraphicsQuality`, `loadGraphicsQuality`, `saveGraphicsQuality` | — |
| [game/simulation.js](../src/game/simulation.js) | `tick` | `bosses/actions.js`, `bosses/registry.js`, `bosses/targeting.js`, `combat/weapons.js`, `core/math.ts`, `effects/feedback.js`, `game/finish.js`, `game/state.js`, `game/training.js`, `hunter/controller.js`, `hunter/field-items.js`, `hunter/motion.js`, `input/buffer.js` |
| [game/solo.ts](../src/game/solo.ts) | `summarizeHunt`, `createSoloGame`, `solo` | `game/diagnostics.ts`, `game/gear.ts`, `game/inventory.ts`, `game/profile.ts`, `game/quests.ts` |
| [game/state.js](../src/game/state.js) | `preparing`, `session`, `viewport`, `controls`, `feedback`, `createControls`, `createMatchState`, `resetMatchState`, `withMatchState`, `withHunter`, `hunterMember`, `activeEncounter` | `content/encounters.ts`, `content/training.ts`, `game/diagnostics.ts` |
| [game/training.js](../src/game/training.js) | `canLeaveTraining`, `toggleTraining`, `stepTraining` | `bosses/controller.js`, `bosses/registry.js`, `combat/bow.js`, `content/training.ts`, `core/math.ts`, `effects/feedback.js`, `game/diagnostics.ts`, `game/state.js` |
| [game/village.js](../src/game/village.js) | `village`, `avatar`, `footprints`, `highlights`, `hovered`, `pointAtVillage`, `walking`, `stopWalking`, `walkToStation`, `currentView`, `arrive`, `stepVillage` | `content/village.ts`, `game/actors.ts`, `game/profile.ts`, `game/solo.ts`, `game/state.js`, `hunter/motion.js`, `village/camera.ts`, `village/model.ts` |
| [hunter/actions.js](../src/hunter/actions.js) | `equip`, `spend`, `act`, `faint`, `reviveHunter`, `roll`, `settleHelmSpirit` | `bosses/behavior.js`, `content/armory.ts`, `content/balance.ts`, `content/hunter-actions.ts`, `content/weapons.ts`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `input/buffer.js` |
| [hunter/armor.js](../src/hunter/armor.js) | `kitLink`, `wear`, `forgeHunter` | `core/canvas.js` |
| [hunter/controller.js](../src/hunter/controller.js) | `hunterStep` | `combat/bow.js`, `combat/damage.js`, `combat/rules.ts`, `combat/weapons.js`, `content/balance.ts`, `content/weapons.ts`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `hunter/actions.js`, `hunter/equipment.js`, `hunter/motion.js`, `hunter/sprint.js`, `input/buffer.js` |
| [hunter/draw.js](../src/hunter/draw.js) | `huntScarf`, `hunter`, `drawSprint` | `content/armory.ts`, `content/weapons.ts`, `core/canvas.js`, `core/math.ts`, `effects/arrows.js`, `effects/chargeblade.js`, `effects/dualblades.js`, `effects/greatsword.js`, `effects/hammer.js`, `effects/longsword.js`, `game/state.js`, `hunter/armor.js`, `hunter/motion.js`, `weapons/glow.js` |
| [hunter/equipment.js](../src/hunter/equipment.js) | `use`, `grip`, `utilities`, `tryArt` | `bosses/moves.js`, `bosses/registry.js`, `combat/bow.js`, `combat/buildup.js`, `combat/damage.js`, `combat/status.js`, `combat/weapons.js`, `combat/zones.js`, `content/balance.ts`, `content/hunter-actions.ts`, `content/items/definitions.ts`, `content/weapons.ts`, `core/colors.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `hunter/actions.js` |
| [hunter/field-items.js](../src/hunter/field-items.js) | `CAPTURE_HP_RATIO`, `CAPTURE_TRANQ_THRESHOLD`, `buffTotal`, `buffRegenBonus`, `tryCapture`, `fieldEffects`, `registerItemEffect`, `hasItemEffect`, `getItemEffect`, `useFieldItem`, `bombPoint`, `tickItems` | `combat/damage.js`, `combat/zones.js`, `content/balance.ts`, `content/hunter-actions.ts`, `content/items/index.ts`, `effects/feedback.js`, `game/finish.js`, `game/state.js` |
| [hunter/motion.js](../src/hunter/motion.js) | `motionState`, `sampleHunter`, `animateHunter`, `poseFields`, `weaponGrip`, `hammerHead`, `greatSwordTip`, `longSwordBlade` | `content/balance.ts`, `content/weapons.ts`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `hunter/sprint.js` |
| [hunter/sprint.js](../src/hunter/sprint.js) | `footfallFX`, `updateSprint` | `core/math.ts`, `effects/feedback.js`, `game/state.js` |
| [input/bindings.js](../src/input/bindings.js) | `bindInput` | `core/canvas.js`, `core/viewport.js`, `game/state.js`, `game/training.js`, `game/village.js`, `input/buffer.js`, `input/commands.js`, `input/pointer.js`, `online/client.js`, `ui/hunt-intro.js`, `ui/menus.js`, `ui/village.js`, `ui/wheel.js` |
| [input/buffer.js](../src/input/buffer.js) | `aimAt`, `closeWheel`, `clearInput`, `holdWheel`, `updateWheel`, `moveDir`, `primaryMoves` | `game/state.js` |
| [input/commands.js](../src/input/commands.js) | `wheelCommands`, `press`, `release`, `syncSteering`, `itemCommands`, `selectWheelSlot`, `chooseWheelSlot` | `content/armory.ts`, `content/items/index.ts`, `content/weapons.ts`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `hunter/actions.js`, `hunter/equipment.js`, `hunter/field-items.js`, `input/buffer.js` |
| [input/pointer.js](../src/input/pointer.js) | `trackPointer`, `syncPointer` | `combat/bow.js`, `core/canvas.js`, `core/viewport.js`, `game/state.js`, `input/buffer.js`, `online/client.js` |
| [main.ts](../src/main.ts) | — | `assets/village/cliff.webp?inline`, `assets/village/craft.webp?inline`, `assets/village/folk.webp?inline`, `assets/village/forgeArm.webp?inline`, `assets/village/forgeKit.webp?inline`, `assets/village/grove.webp?inline`, `assets/village/guild.webp?inline`, `assets/village/locals.webp?inline`, `assets/village/road.webp?inline`, `assets/village/smithTools.webp?inline`, `assets/village/streetKit.webp?inline`, `assets/village/trainingGate.webp?inline`, `assets/village/valley.webp?inline`, `assets/village/villageGear.webp?inline`, `content/weapons.ts`, `core/canvas.js`, `core/viewport.js`, `game/arena.js`, `game/content-check.js`, `game/loop.js`, `game/save.ts`, `game/solo.ts`, `hunter/armor.js`, `input/bindings.js`, `online/client.js`, `scenes/sprite-preview.js`, `ui/menus.js`, `ui/panels.js`, `ui/supplies.js`, `world/village/art.js` |
| [online/client.js](../src/online/client.js) | `applyOnlineView`, `bindOnline`, `clearOnlineInput`, `leaveOnline`, `onlineHunt`, `onlineRoom`, `sendInput` | `bosses/registry.js`, `content/encounters.ts`, `core/canvas.js`, `core/math.ts`, `game/arena.js`, `game/state.js`, `hunter/motion.js`, `input/buffer.js`, `online/playback.js`, `online/prediction.js`, `ui/panels.js`, `ui/party-hud.js`, `ui/results.js` |
| [online/playback.js](../src/online/playback.js) | `createSnapshotPlayback` | `core/math.ts`, `game/match.js` |
| [online/prediction.js](../src/online/prediction.js) | `createHunterPrediction` | `bosses/registry.js`, `content/encounters.ts`, `core/math.ts`, `game/match.js`, `game/state.js`, `hunter/controller.js`, `input/buffer.js`, `input/commands.js` |
| [scenes/battle.js](../src/scenes/battle.js) | `battle` | `bosses/registry.js`, `bosses/views.js`, `core/canvas.js`, `core/colors.js`, `core/math.ts`, `core/viewport.js`, `effects/arrows.js`, `effects/bow.js`, `effects/conditions.js`, `effects/draw.js`, `effects/hammer.js`, `effects/hunter-extras.js`, `effects/longsword.js`, `game/arena.js`, `game/state.js`, `hunter/draw.js`, `hunter/field-items.js`, `ui/debug-overlay.js`, `ui/hud.js`, `ui/notifications.js`, `world/shared/atmosphere.js`, `world/shared/environment-view.js` |
| [scenes/sprite-preview.js](../src/scenes/sprite-preview.js) | `startSpritePreview` | `core/canvas.js`, `core/viewport.js`, `effects/sprite-art.js`, `game/state.js` |
| [scenes/title.js](../src/scenes/title.js) | `villagePreviews`, `titleScene` | `bosses/views.js`, `core/canvas.js`, `game/arena.js`, `game/state.js`, `world/arenas/verdant/forest-title.js`, `wyvern/flames.js` |
| [scenes/village.js](../src/scenes/village.js) | `villageScene` | `content/village.ts`, `core/canvas.js`, `game/state.js`, `game/village.js`, `hunter/draw.js`, `village/model.ts`, `world/village.js`, `world/village/art.js`, `world/village/land.js`, `world/village/life.js`, `world/village/sky.js` |
| [ui/armory-art.js](../src/ui/armory-art.js) | `categoryGlyph`, `weaponBadge` | `core/canvas.js` |
| [ui/components.js](../src/ui/components.js) | `rarityTier`, `rarityLabel`, `createRarityTag`, `attachTooltip`, `createItemSlot`, `createEquipmentSlot`, `diffStats`, `createStatComparison`, `createSkillBadge`, `createProgressBar` | `core/math.ts`, `ui/item-icons.js` |
| [ui/conditions.js](../src/ui/conditions.js) | `iconTone`, `toneFill`, `badge`, `hunterStates`, `bossStates`, `remainingFraction`, `drawStates`, `statusPulse` | `combat/rules.ts`, `content/attributes.ts`, `content/balance.ts`, `content/weapons.ts`, `core/canvas.js`, `core/math.ts`, `game/state.js`, `ui/primitives.js` |
| [ui/debug-overlay.js](../src/ui/debug-overlay.js) | `drawHitboxDebug`, `drawAiDebug` | `combat/attributes.ts`, `combat/zones.js`, `core/canvas.js`, `core/math.ts`, `game/state.js`, `hunter/field-items.js` |
| [ui/gear.js](../src/ui/gear.js) | `showGear`, `showSmithy` | `combat/attributes.ts`, `content/armor.ts`, `content/catalog.ts`, `game/gear.ts`, `game/profile.ts`, `ui/components.js` |
| [ui/guide.js](../src/ui/guide.js) | `selectPage`, `pages`, `pageIndex` | `core/canvas.js` |
| [ui/hud.js](../src/ui/hud.js) | `drawHUD` | `combat/status.js`, `content/armory.ts`, `content/balance.ts`, `content/training.ts`, `content/weapons.ts`, `core/canvas.js`, `core/math.ts`, `core/viewport.js`, `game/diagnostics.ts`, `game/state.js`, `game/training.js`, `hunter/armor.js`, `input/buffer.js`, `ui/conditions.js`, `ui/primitives.js`, `ui/radar.js`, `ui/supplies.js` |
| [ui/hunt-intro.js](../src/ui/hunt-intro.js) | `skipHuntIntro`, `launchHunt` | `core/canvas.js`, `game/state.js`, `ui/hunter-board.js`, `ui/menu-motion.js` |
| [ui/hunter-board.js](../src/ui/hunter-board.js) | `stars`, `targetArt`, `showEncounter` | `bosses/views.js`, `content/encounters.ts`, `core/canvas.js`, `game/arena.js`, `game/state.js`, `ui/quest-board.js` |
| [ui/icons.js](../src/ui/icons.js) | `icons` | `core/canvas.js` |
| [ui/item-icons.js](../src/ui/item-icons.js) | `itemIconSvg`, `uiIconSvg` | — |
| [ui/loadout.js](../src/ui/loadout.js) | `bindLoadout`, `showEquipped`, `equipPreview`, `rotateWeapon`, `showArmory` | `content/armory.ts`, `core/canvas.js`, `game/profile.ts`, `game/solo.ts`, `game/state.js`, `ui/armory-art.js`, `weapons/glow.js` |
| [ui/menu-motion.js](../src/ui/menu-motion.js) | `canAnimate`, `stopMenuMotion`, `changeMenu` | `core/canvas.js` |
| [ui/menus.js](../src/ui/menus.js) | `handleMenu`, `leaveHunt`, `pause`, `bindMenus`, `syncMenu`, `menu` | `core/canvas.js`, `core/viewport.js`, `game/encounter.js`, `game/loop.js`, `game/profile.ts`, `game/quests.ts`, `game/settings.ts`, `game/solo.ts`, `game/state.js`, `game/training.js`, `input/buffer.js`, `online/client.js`, `ui/guide.js`, `ui/hunt-intro.js`, `ui/icons.js`, `ui/loadout.js`, `ui/navigation.js`, `ui/panels.js`, `ui/quest-board.js`, `ui/village.js`, `ui/wheel.js` |
| [ui/navigation.js](../src/ui/navigation.js) | `tabs`, `backToBoard`, `openPage` | `core/canvas.js`, `game/state.js`, `game/village.js`, `ui/hunter-board.js`, `ui/loadout.js`, `ui/menu-motion.js`, `ui/panels.js` |
| [ui/notifications.js](../src/ui/notifications.js) | `drawNotifications` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `ui/conditions.js` |
| [ui/panels.js](../src/ui/panels.js) | `panels` | `core/canvas.js`, `game/state.js` |
| [ui/party-hud.js](../src/ui/party-hud.js) | `updatePartyHud` | `content/balance.ts`, `content/weapons.ts`, `core/canvas.js`, `core/colors.js`, `ui/primitives.js` |
| [ui/primitives.js](../src/ui/primitives.js) | `gem`, `panelCanvas`, `hudText` | `core/canvas.js`, `core/math.ts` |
| [ui/quest-board.js](../src/ui/quest-board.js) | `selectedQuest`, `showQuests` | `content/catalog.ts`, `core/canvas.js`, `core/math.ts`, `game/inventory.ts`, `game/quests.ts`, `game/solo.ts`, `game/state.js` |
| [ui/radar.js](../src/ui/radar.js) | `sensorHud` | `bosses/registry.js`, `core/canvas.js`, `core/math.ts`, `game/arena.js`, `game/state.js`, `ui/primitives.js` |
| [ui/results.js](../src/ui/results.js) | `result` | `content/catalog.ts`, `content/encounters.ts`, `core/canvas.js`, `core/math.ts`, `game/solo.ts`, `game/state.js`, `ui/panels.js` |
| [ui/shop.js](../src/ui/shop.js) | `resetShopView`, `isShopOpen`, `closeShop`, `showShop`, `openShop` | `content/catalog.ts`, `core/canvas.js`, `game/inventory.ts`, `game/solo.ts`, `ui/item-icons.js` |
| [ui/supplies.js](../src/ui/supplies.js) | `supplies`, `drawSupplyGlyphs` | `core/canvas.js`, `core/math.ts`, `ui/primitives.js` |
| [ui/trade.js](../src/ui/trade.js) | `showTrade` | `content/catalog.ts`, `core/canvas.js`, `game/inventory.ts`, `game/profile.ts`, `game/solo.ts`, `game/state.js`, `ui/components.js`, `ui/gear.js`, `ui/loadout.js` |
| [ui/village.js](../src/ui/village.js) | `skipVillageTransition`, `showVillage`, `enterVillage`, `refreshVillage`, `villageKey`, `villageClick`, `bindVillage`, `showSettings` | `content/village.ts`, `core/canvas.js`, `game/encounter.js`, `game/state.js`, `game/village.js`, `input/buffer.js`, `ui/menu-motion.js`, `ui/navigation.js`, `ui/panels.js`, `ui/shop.js`, `ui/trade.js`, `village/camera.ts`, `village/model.ts`, `world/village/art.js`, `world/village/land.js` |
| [ui/wheel.js](../src/ui/wheel.js) | `pointWheel`, `syncWheel` | `combat/status.js`, `content/armory.ts`, `content/items/index.ts`, `content/weapons.ts`, `core/canvas.js`, `core/math.ts`, `game/state.js`, `input/commands.js`, `ui/item-icons.js` |
| [village/camera.ts](../src/village/camera.ts) | `villageView`, `followHunter`, `pointerInVillage` | `content/village.ts` |
| [village/model.ts](../src/village/model.ts) | `stationAt`, `groundAt`, `hunterScale`, `stationHit`, `createVillage`, `moveHunter` | `content/village.ts`, `village/camera.ts` |
| [weapons/appearance.js](../src/weapons/appearance.js) | `registerWeaponPainter`, `validateAppearance`, `customIcon`, `paintWeapon` | `core/canvas.js` |
| [weapons/glow.js](../src/weapons/glow.js) | `arrow`, `equippedArm`, `illustrate`, `accessory`, `drawArm`, `drawChargeShield`, `drawChargeAxe` | `content/weapons.ts`, `core/canvas.js`, `core/math.ts`, `game/state.js`, `weapons/appearance.js`, `weapons/model.js` |
| [weapons/model.js](../src/weapons/model.js) | `greatCrystal`, `greatEdge`, `greatRune`, `emberKatana`, `roseTalon`, `violetMaul`, `frostBow`, `chargeSword`, `chargeShield`, `chargeAxe`, `saya`, `quiver`, `crystalArrow`, `smithy`, `enamel` | `content/weapons.ts`, `core/canvas.js`, `core/math.ts` |
| [world/arenas/training/training.js](../src/world/arenas/training/training.js) | `trainingView` | `bosses/dummy-art.js`, `content/training.ts`, `core/canvas.js`, `core/math.ts`, `game/state.js`, `world/village.js`, `world/village/art.js`, `world/village/land.js` |
| [world/arenas/verdant/forest-title.js](../src/world/arenas/verdant/forest-title.js) | `forestTitle`, `preview`, `thumbnail`, `hunterPortrait` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `hunter/draw.js`, `world/arenas/verdant/forest.js`, `world/arenas/verdant/objects.js`, `world/overlook.js`, `world/shared/atmosphere.js` |
| [world/arenas/verdant/forest.js](../src/world/arenas/verdant/forest.js) | `thicket`, `background`, `grass`, `banner`, `bones`, `makeWorld`, `forestLayers`, `getForestLayers` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `world/shared/atmosphere.js` |
| [world/arenas/verdant/objects.js](../src/world/arenas/verdant/objects.js) | `foliageBorder`, `walls`, `showHazards` | `content/maps/falling-objects.ts`, `core/canvas.js`, `core/math.ts`, `game/state.js`, `ui/primitives.js`, `world/arenas/verdant/forest.js` |
| [world/arenas/verdant/verdant.js](../src/world/arenas/verdant/verdant.js) | `forestView` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `ui/primitives.js`, `world/arenas/verdant/forest-title.js`, `world/arenas/verdant/forest.js`, `world/arenas/verdant/objects.js`, `world/shared/atmosphere.js`, `world/shared/trap.js` |
| [world/overlook-terrain.js](../src/world/overlook-terrain.js) | `villageTrails`, `outcrop`, `hillsideFlowers` | `core/canvas.js`, `core/math.ts`, `world/village/art.js`, `world/village/land.js` |
| [world/overlook.js](../src/world/overlook.js) | `overlook` | `core/canvas.js`, `game/state.js`, `hunter/armor.js`, `hunter/draw.js`, `weapons/glow.js`, `world/overlook-terrain.js`, `world/village.js`, `world/village/art.js`, `world/village/land.js`, `world/village/sky.js` |
| [world/shared/atmosphere.js](../src/world/shared/atmosphere.js) | `sunForest`, `fallingPetals`, `vignette`, `embers`, `stream`, `projectedShadows`, `groundPulse` | `content/weapons.ts`, `core/canvas.js`, `core/math.ts`, `game/state.js` |
| [world/shared/environment-view.js](../src/world/shared/environment-view.js) | `registerEnvironmentView`, `environmentView` | `core/handlers.js`, `world/arenas/verdant/objects.js` |
| [world/shared/hazards.js](../src/world/shared/hazards.js) | `registerEnvironment`, `checkEnvironment`, `createHazards`, `environmentHandler`, `environmentHit` | `bosses/moves.js`, `combat/damage.js`, `combat/zones.js`, `content/maps/falling-objects.ts`, `core/handlers.js`, `core/math.ts`, `effects/feedback.js` |
| [world/shared/trap.js](../src/world/shared/trap.js) | `trapArt` | `core/canvas.js`, `core/math.ts`, `game/state.js` |
| [world/village.js](../src/world/village.js) | `bunting`, `villageReturnGate`, `landmark`, `paintStreet` | `content/village.ts`, `core/canvas.js`, `game/solo.ts`, `world/village/art.js`, `world/village/land.js`, `world/village/market.js`, `world/village/outskirts.js`, `world/village/sky.js`, `world/village/smith.js` |
| [world/village/art.js](../src/world/village/art.js) | `preloadVillage`, `hasVillageArt`, `landscapeTile`, `villageReady`, `sprite`, `spriteCrop`, `paintRoadTerrain`, `paintCliffTerrain`, `valley`, `facade`, `groundShadow`, `stoneBase` | `core/canvas.js` |
| [world/village/fire.js](../src/world/village/fire.js) | `embers`, `smoke` | `core/canvas.js` |
| [world/village/land.js](../src/world/village/land.js) | `liveGrassCluster`, `liveWildflower`, `drawFernFrond`, `railFence`, `warmRoadCache`, `landscape`, `trees`, `canopyShade`, `foreground`, `windmillSails` | `content/village.ts`, `core/canvas.js`, `core/math.ts`, `world/village/art.js` |
| [world/village/life.js](../src/world/village/life.js) | `legPose`, `streetLife` | `core/canvas.js`, `core/math.ts`, `game/solo.ts`, `village/model.ts`, `world/village/art.js`, `world/village/pets.js` |
| [world/village/market.js](../src/world/village/market.js) | `shop`, `board` | `core/canvas.js`, `world/village/art.js` |
| [world/village/outskirts.js](../src/world/village/outskirts.js) | `gate`, `training`, `camp` | `core/canvas.js`, `world/village/art.js`, `world/village/fire.js` |
| [world/village/pets.js](../src/world/village/pets.js) | `petStride`, `pet` | `core/canvas.js`, `core/math.ts`, `world/village/art.js` |
| [world/village/sky.js](../src/world/village/sky.js) | `birds`, `sky`, `sunlight` | `content/village.ts`, `core/canvas.js`, `world/village/art.js` |
| [world/village/smith.js](../src/world/village/smith.js) | `hammerPose`, `rackSwing`, `forge` | `core/canvas.js`, `core/math.ts`, `world/village/art.js`, `world/village/fire.js` |
| [wyvern/actor.ts](../src/wyvern/actor.ts) | `createWyvern` | `content/encounters.ts`, `game/boss-state.ts`, `wyvern/patterns.ts` |
| [wyvern/anatomy.js](../src/wyvern/anatomy.js) | `wyvern` | `bosses/point.js`, `core/math.ts`, `game/state.js`, `wyvern/actor.ts`, `wyvern/skeleton.js` |
| [wyvern/brain.js](../src/wyvern/brain.js) | `topple`, `setMove`, `chooseMove`, `attack` | `bosses/moves.js`, `bosses/phases.js`, `content/hunter-actions.ts`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `wyvern/patterns.ts` |
| [wyvern/carapace.js](../src/wyvern/carapace.js) | `scute`, `spike`, `torso`, `neck`, `tailLinks`, `leg` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `wyvern/flames.js` |
| [wyvern/contact.js](../src/wyvern/contact.js) | `jawContact`, `sweepContact`, `rushContact`, `plumeY`, `plumeRadius`, `breathContact` | `core/math.ts` |
| [wyvern/controller.js](../src/wyvern/controller.js) | `wyvernActions`, `fireSpan`, `diveLanding`, `diveRange`, `chargeDistance`, `chargeSkid` | `bosses/patterns.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `wyvern/brain.js`, `wyvern/gait.js`, `wyvern/patterns.ts`, `wyvern/skills/bite.js`, `wyvern/skills/charge.js`, `wyvern/skills/cinderNova.js`, `wyvern/skills/dive.js`, `wyvern/skills/fire.js`, `wyvern/skills/fireRain.js`, `wyvern/skills/infernalTail.js`, `wyvern/skills/magmaEruption.js`, `wyvern/skills/roar.js`, `wyvern/skills/stomp.js`, `wyvern/skills/tail.js`, `wyvern/skills/wingBlast.js` |
| [wyvern/draw.js](../src/wyvern/draw.js) | `along`, `drawPartDebris`, `monster` | `core/canvas.js`, `core/math.ts`, `effects/conditions.js`, `game/state.js`, `wyvern/carapace.js`, `wyvern/flames.js`, `wyvern/head.js`, `wyvern/patterns.ts`, `wyvern/skeleton.js`, `wyvern/wing.js` |
| [wyvern/flames.js](../src/wyvern/flames.js) | `bloom`, `blaze` | `core/canvas.js`, `core/math.ts`, `game/state.js` |
| [wyvern/gait.js](../src/wyvern/gait.js) | `advanceStride`, `legsAt` | `core/math.ts` |
| [wyvern/head.js](../src/wyvern/head.js) | `horn`, `cheekScale`, `noseHorn`, `frontFace`, `face` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `wyvern/flames.js`, `wyvern/skeleton.js` |
| [wyvern/patterns.ts](../src/wyvern/patterns.ts) | `attacks`, `phases`, `Attack`, `FireRainTarget`, `Fireball`, `fireballPoint`, `PatternState`, `attackDuration`, `pickAttack`, `planCombo` | `content/balance.ts`, `content/encounter-types.ts`, `content/monsters/cindercrest-wyvern/attacks.ts`, `core/math.ts` |
| [wyvern/skeleton.js](../src/wyvern/skeleton.js) | `noseMount`, `headScaleMounts`, `hornMounts`, `lostHeadScale`, `skeleton`, `headTransform` | `core/math.ts`, `game/state.js`, `wyvern/gait.js`, `wyvern/patterns.ts` |
| [wyvern/skill-art.js](../src/wyvern/skill-art.js) | `skillArt`, `groundImpact` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `wyvern/flames.js`, `wyvern/patterns.ts` |
| [wyvern/skills/bite.js](../src/wyvern/skills/bite.js) | `bite` | `bosses/controller.js`, `bosses/point.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `wyvern/contact.js`, `wyvern/patterns.ts` |
| [wyvern/skills/charge.js](../src/wyvern/skills/charge.js) | `chargeDistance`, `chargeSkid`, `charge` | `bosses/controller.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `wyvern/contact.js`, `wyvern/patterns.ts` |
| [wyvern/skills/cinderNova.js](../src/wyvern/skills/cinderNova.js) | `cinderNova` | `bosses/controller.js`, `bosses/moves.js`, `bosses/registry.js`, `combat/damage.js`, `combat/zones.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `wyvern/patterns.ts` |
| [wyvern/skills/dive.js](../src/wyvern/skills/dive.js) | `diveLanding`, `diveRange`, `dive` | `bosses/controller.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `wyvern/patterns.ts` |
| [wyvern/skills/fire.js](../src/wyvern/skills/fire.js) | `fireSpan`, `fire` | `bosses/controller.js`, `bosses/point.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `wyvern/contact.js`, `wyvern/patterns.ts` |
| [wyvern/skills/fireRain.js](../src/wyvern/skills/fireRain.js) | `landFireballs`, `fireRain` | `bosses/controller.js`, `bosses/point.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `wyvern/patterns.ts` |
| [wyvern/skills/infernalTail.js](../src/wyvern/skills/infernalTail.js) | `stepFlameZones`, `infernalTail` | `bosses/controller.js`, `bosses/point.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `wyvern/contact.js`, `wyvern/patterns.ts` |
| [wyvern/skills/magmaEruption.js](../src/wyvern/skills/magmaEruption.js) | `stepMagmaVents`, `magmaEruption` | `bosses/controller.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `wyvern/patterns.ts` |
| [wyvern/skills/roar.js](../src/wyvern/skills/roar.js) | `roar` | `bosses/controller.js`, `bosses/point.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `wyvern/patterns.ts` |
| [wyvern/skills/stomp.js](../src/wyvern/skills/stomp.js) | `stomp` | `bosses/controller.js`, `core/math.ts`, `effects/feedback.js`, `wyvern/patterns.ts` |
| [wyvern/skills/tail.js](../src/wyvern/skills/tail.js) | `tail` | `bosses/controller.js`, `bosses/point.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `wyvern/contact.js`, `wyvern/patterns.ts` |
| [wyvern/skills/wingBlast.js](../src/wyvern/skills/wingBlast.js) | `wingBlast` | `bosses/controller.js`, `core/math.ts`, `effects/feedback.js`, `game/state.js`, `wyvern/patterns.ts` |
| [wyvern/view.js](../src/wyvern/view.js) | `wyvernView` | `bosses/point.js`, `core/canvas.js`, `core/math.ts`, `effects/warnings.js`, `game/state.js`, `wyvern/draw.js`, `wyvern/patterns.ts`, `wyvern/skeleton.js` |
| [wyvern/wing.js](../src/wyvern/wing.js) | `wing` | `core/canvas.js`, `core/math.ts`, `game/state.js`, `wyvern/carapace.js`, `wyvern/flames.js` |

## Máy chủ co-op

| Tệp | Tên export | Import nội bộ |
| --- | --- | --- |
| [api/ws.js](../api/ws.js) | `default` | `server/memory-store.js`, `server/redis-store.js`, `server/ws-server.js` |
| [server/memory-store.js](../server/memory-store.js) | `memoryStore` | — |
| [server/protocol.js](../server/protocol.js) | `message` | `src/content/encounters.ts`, `src/content/weapons.ts` |
| [server/redis-store.js](../server/redis-store.js) | `redisStore` | — |
| [server/room-runner.js](../server/room-runner.js) | `runRoom` | `src/game/match.js`, `src/game/party-match.js` |
| [server/snapshot.js](../server/snapshot.js) | `snapshotForHunter` | — |
| [server/ws-server.js](../server/ws-server.js) | `createWsServer` | `server/protocol.js`, `server/room-runner.js`, `server/snapshot.js` |

## Kiểm thử

- [tests/attributes.test.mjs](../tests/attributes.test.mjs)
  - `Physical affinity, part resistance and defense use separate modifiers`
  - `No affinity rolls for starter items and armor bonuses are computed without mutating the item`
  - `A variant does not inherit starter venom or shock, but retains mechanical stun`
  - `Any variant can apply paralysis or stun, and sleep boosts only the next physical strike`
  - `Burn and bleed tick independently, expire, and cannot claim more HP than removed`
  - `Blast caps the killing blow and practice stays neutral to CC and monster resistances`
  - `Hunter protection stacks by type, caps once and distinguishes fire from burn`
  - `Part status resistance only overrides its own key and invalid content is rejected`
  - `A break cannot erase simultaneous sleep and wake-up doubles physical power once`
  - `Stagger cancels vulnerable attacks, respects cooldown and cannot interrupt nova or knockdown`
- [tests/bow.test.mjs](../tests/bow.test.mjs)
  - `A stationary pointer tracks camera zoom and shake, wheels and focus suspend aiming`
  - `Bow holds maximum charge, strafes backwards, jumps and fires toward the mouseup point`
  - `Spread and Dragon Piercer track the cursor through windup and lock on release`
  - `Arrow preview and swept collision agree on the nearest wing, even across a long step`
  - `Three distinct Bow stances release one progressively larger, stronger arrow`
  - `Spread releases five arrows with a short impact pause and one launch wave`
  - `Paralysis builds more slowly, shares resistance across weapons and cannot chain during a knockdown`
  - `Every Dragon Piercer cut pauses solo play, including multiple cuts in a single step`
  - `Piercer counts only distance inside the target, excluding gaps and overlapping hit zones`
  - `Dragon Piercer cuts and damage are stable across step sizes, rendering never deals damage`
  - `A co-op checkpoint preserves the dragon flight and distance to the next cut`
  - `Co-op validates aim and keeps each Bow direction independent across a checkpoint`
  - `Enhanced Bow wind-dust, Spread ice blast, Dragon Piercer charge, snapping dragon and cuts render cleanly in both quality modes`
- [tests/chargeblade.test.mjs](../tests/chargeblade.test.mjs)
  - `Charge Blade chains two distinct sword slashes into a heavy forward shield thrust in both directions`
  - `Charge Blade Guard drains stamina by hit weight, regens slowly while held, Guard-Breaks past threshold, and Perfect Guards`
  - `SAED morphs into a giant golden axe, unleashes a 6-phial chain explosion, and builds heavy Paralysis`
  - `Co-op checkpoints preserve active SAED chain phial eruptions and replicate Charge Blade effects`
  - `Charge Blade aerial plunge slams the giant horned shield downward and triggers a ground shock crater`
  - `Charge Blade models, icon, Morph Axe, shield aura, and all VFX render cleanly in both quality modes`
- [tests/conditions.test.mjs](../tests/conditions.test.mjs)
  - `Hunter DoTs keep separate tick phases through pause, hitstop, refresh and expiry`
  - `Two rolls clear a fresh burn while poison persists past Mega Potion until Antidote is used`
  - `Potion regeneration starts on consumption and pays five capped ticks in simulation time`
  - `A second potion restarts the regen clock without stacking ticks`
  - `Both roar and buildup stun lock for one full second after knockback`
  - `Venom decays after grace, blocks refresh, raises resistance and counts actual HP`
  - `Flash and trap have independent diminishing returns shared by the party and reset on restart`
  - `Status rings use individual activation spans and omit untimed effects`
  - `Overlapping conditions and counter timers render on both sides at both qualities without advancing combat`
  - `Attack Up expires on the final simulation step after both perfect defenses`
  - `Hunter and boss icons change on the first frame inside the HUD throttle window`
- [tests/content.test.mjs](../tests/content.test.mjs)
  - `Catalogs reject duplicate and invalid IDs and protect nested data`
  - `A quest, part reward, material and upgrade validate without granting content`
  - `Reject broken references, invalid drops, duplicate ingredients and cycles`
  - `Prepared equipment adjusts physical hits and wear only for its owner`
  - `Bindings require real models and dispatch variant art in grip space`
- [tests/controls.test.mjs](../tests/controls.test.mjs)
  - `Armory groups variants by weapon type without changing combat slots`
  - `Input, steering, wheels, HUD, menus and results`
  - `Co-op keeps playing on focus loss, reconnects a silent socket and allows leaving`
- [tests/coop-ws.test.mjs](../tests/coop-ws.test.mjs)
  - `WebSocket rooms enforce four seats, sync across instances and recover on reconnect and owner loss`
  - `A room keeps simulating while its snapshot exchange is waiting for Redis`
  - `Redis shares room authority and recovers a running match across gateways`
- [tests/diagnostics.test.mjs](../tests/diagnostics.test.mjs)
  - `Diagnostics tracks DPS, crits, category breakdown, and training idle reset accurately`
  - `Live combat records exact damage into diagnostics and debug overlays render read-only`
- [tests/dualblades.test.mjs](../tests/dualblades.test.mjs)
  - `Dual Blades chains four distinct combo attacks in both directions`
  - `Shrouded Counter negates damage and shreds continuously across the Wyvern upper body from either end`
  - `Demon Dance unleashes continuous flurry hits and a crimson X-finisher across both quality modes`
  - `Demon Dance grants super armor, strikes behind the Hunter, and uses softer Dual Blades hitstop/shake`
  - `Demon Dance spawns varied non-fixed slash seeds and renders the expanding ghost demon phantom cleanly`
  - `Co-op snapshots replicate Dual Blades counter spine shred and Demon Dance effects`
  - `Dual Blades venom drip and poisoned Wyvern mouth drool render cleanly across quality modes`
  - `Dual Blades Spiral Drill Plunge spins rapidly, scores multi-hit descent, and renders cleanly`
- [tests/encounters.test.mjs](../tests/encounters.test.mjs)
  - `Map, anatomy and actions vary independently across concurrent hunts`
  - `Alternate model survives co-op checkpoint and legacy hazards migrate once`
  - `A two-zone boss uses its own render hooks, mount, damage, poison and part rules`
  - `Hunter Board only offers registered pairs and starts the chosen hunt`
  - `Custom environments register cleanly and landscape caches stay isolated`
  - `Geometry probes restore both facings without disturbing the active hunt`
  - `A custom skill samples the current pose and cannot hit after an interruption`
  - `A wyvern can change its opener, costs and phase timings without mutating Cindercrest`
  - `Part breaks invalidate queued wing and tail moves and survive party restore`
  - `A new move cancels the old pose, impact and recovery even when restarting the same attack`
  - `Map-specific falling objects respect custom triggers, damage and one-use rules`
- [tests/exercise.test.mjs](../tests/exercise.test.mjs)
  - `Every weapon, art, wall slam and trap works in either direction`
- [tests/fuzz.test.mjs](../tests/fuzz.test.mjs)
  - `Twenty-four simulated fights conserve HP and finish with finite poses`
- [tests/gait.test.mjs](../tests/gait.test.mjs)
  - `Feet, landings, turns and motion at 30 to 144 Hz`
  - `Mid-run sheathing stays foot-locked, smooth across weapons, and responsive at 144 Hz`
- [tests/graphics.test.mjs](../tests/graphics.test.mjs)
  - `Graphics quality persists cleanly and falls back to auto on invalid values`
  - `Auto quality lowers on sustained slow frames, defers resize during hitstop, and resets on manual switch`
  - `Reduced graphics cuts canvas pixels and draw calls in both Battle and Hunter Village while keeping save/end balanced`
- [tests/greatsword.test.mjs](../tests/greatsword.test.mjs)
  - `Great Sword charge edge reaches the point and the cached art draws in both directions`
  - `Great Sword charge poses deepen to the floor and True Charge rises into an overhead cut`
  - `Charge Armor protects the higher held tiers from a Wyvern stomp and lets them strike`
  - `Charge Armor covers the downswing until contact and a lethal hit still faints the Hunter`
  - `True Charge absorbs a stomp during windup and downswing and loses armor after impact`
  - `Charged slashes publish one blade-tip impact even when they miss`
  - `Great Sword tiers and tackle deal damage and True Charge replicates one red impact`
  - `Charge Slash ribbons render smoothly across tiers, directions, recovery and quality modes`
  - `True Charge applies its boosted hitstop scale on impact`
  - `Great Sword Guillotine Plunge cleaves downward with bespoke airborne and landing FX`
- [tests/hammer.test.mjs](../tests/hammer.test.mjs)
  - `Only a true stun raises the shared threshold, and downed hits cannot prime the next one`
  - `Hammer winds back further and delivers three progressively heavier ground impacts`
  - `Golf Swing holds Lv. 3 indefinitely and only counters during release`
  - `Hammer Counter catches nearby attacks at the outer edge of the sweep only once`
  - `Golf Swing cannot counter before the forward sweep, behind the Hunter or outside the attack`
  - `Meteor Slam travels the full distance from afar and stops in front of a close target`
  - `Meteor Slam hits on landing and rising stones hit again after a ground or aerial start`
  - `Meteor rocks stop once per contact, pause with the simulation and miss a distant Wyvern`
  - `Co-op checkpoints preserve the eruption owner and spent rock hits`
  - `Co-op preserves a full golf charge and replicates the upswing and Meteor Slam`
  - `Co-op publishes the clash before the swing hits and only protects the parrying Hunter`
  - `Hammer Somersault Plunge spins into a seismic slam with boosted KO stun across quality modes`
- [tests/headless-match.test.mjs](../tests/headless-match.test.mjs)
  - `A seeded hunt reaches results without a DOM and conserves damage`
  - `A headless hunt keeps its starting weapon even on X release`
- [tests/items.test.mjs](../tests/items.test.mjs)
  - `Item Effect Registry supports registering custom handlers without modifying core systems`
  - `Dynamic pouch, wheel commands, cooldowns, buffs, debuffs and throwables work end-to-end`
  - `Max Potion, Demondrug stacking, Dash Juice stamina reduction, Shock Trap and Tranq Capture work end-to-end`
- [tests/longsword.test.mjs](../tests/longsword.test.mjs)
  - `Long Sword effects follow mirrored strikes and add no delayed damage`
  - `Weapon Art can buffer during an aerial slash and chain without resetting height`
  - `Holding primary chains a downward cut, a rising cut, and a horizontal sweep`
  - `The Long Sword trail resets when steering and Plunging Slash leaves one landing burst`
  - `Co-op snapshots carry a Roundslash even when it misses`
  - `A co-op Iai screen cut appears on a successful counter and expires in snapshots`
  - `Long Sword Crescent Moon Plunge emits airborne crescent and landing burst across quality modes`
- [tests/modules.test.mjs](../tests/modules.test.mjs)
  - `The runtime module graph is acyclic and ships without external modules`
- [tests/party.test.mjs](../tests/party.test.mjs)
  - `A grapple publishes the anchor and all three mounted contacts in order`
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
  - `Predicted movement progresses between simulation ticks on a high refresh display`
- [tests/progression.test.mjs](../tests/progression.test.mjs)
  - `Shop buys fill pouch first then overflow to box, sells only box goods, and enforces limits`
  - `Issued supplies are consumed before personal stock on retries, abandon and defeat`
  - `First clear funds a single forge without wing breaks and persists ownership separately from Equip`
  - `Saves reject corrupt references, invalid stacks and unknown versions without overwriting data`
  - `Stale tabs and failed writes leave the last committed profile intact`
  - `Version 1 migrates on write and queued saves preserve order across a failed write`
  - `Smithy branches preserve parents and equipped snapshots, with one bonus per set threshold`
  - `Old profiles retain rank from clears, mastery counts only wins on the selected weapon type`
- [tests/quests.test.mjs](../tests/quests.test.mjs)
  - `Shared encounter quests gate on clears and persist independent records across old saves`
  - `A timed hunt respects pause and hitstop and expires before another attack`
  - `Extra faint preserves spent supplies and part progress, then fails on the limit`
  - `Reject invalid quest limits and unknown objectives while accepting capture objectives`
- [tests/rig-check.test.mjs](../tests/rig-check.test.mjs)
  - `Joint transforms stay finite across poses`
- [tests/rules.test.mjs](../tests/rules.test.mjs)
  - `Each weapon has its own action and independent inventory`
  - `Every weapon and bow coating lose a smaller share of their durability on contact`
  - `Charge boundaries include full charge and late release`
  - `Aerial weak spots and explicit facing control the sweep`
  - `Part thresholds and lethal hits never double count damage`
  - `Armor contact mirrors with the attack direction and hit feedback tracks HP lost`
  - `Broken wings and tail disable their attacks, broken horns extend breath charge`
- [tests/shop.test.mjs](../tests/shop.test.mjs)
  - `maxBuyQuantity and maxSellQuantity respect gold, pouch + box capacity, and box stock`
  - `2-tab Shop UI supports Buy (with categories & stepper) and Sell (including Monster Materials)`
- [tests/solo.test.mjs](../tests/solo.test.mjs)
  - `Owned variants keep their identity per weapon type across preview, preparation and swaps`
  - `Only the active run can settle once and the report survives actor resets`
  - `Browser preparation survives abandon, victory, retry and defeat without leaking into Node`
- [tests/sprites.test.mjs](../tests/sprites.test.mjs)
  - `The fire rain sprite imports reproducibly with ordered frames and timing`
  - `Sprite import rejects blank frames, opaque backgrounds and invalid PNG data`
- [tests/stabilization.test.mjs](../tests/stabilization.test.mjs)
  - `Solo hunt settles immediately at finish before ending cinematic completes`
  - `Standardized Hunter revive resets transient combat states, buffs, debuffs and bombs`
  - `Wyvern AI recognizes hunterAction.hone as sharpening and punishes with combos`
  - `Save validation enforces cross-field consistency for clears, mastery, bestTimes and pouch`
- [tests/support/setup.mjs](../tests/support/setup.mjs) · `listeners`, `stack`, `count`, `prepareGame`
- [tests/support/surface.mjs](../tests/support/surface.mjs) · `listeners`, `count`, `stack`
- [tests/title-overlook.test.mjs](../tests/title-overlook.test.mjs)
  - `The solo entrance frames the arena before the hunt clock and actors advance`
  - `Home always draws the Great Sword overlook without changing the loadout or combat`
- [tests/training.test.mjs](../tests/training.test.mjs)
  - `Practice has no quest result, supports every weapon and preserves equipment`
  - `Stationary dummy never attacks, pause freezes attacks, toggling clears pending fireballs`
  - `Club only hits inside the warning, stays forward and never launches fire`
  - `Independent switches repeat one move or alternate both, then stop and fade`
  - `Timbermaw always fires toward the gate and tail contacts follow its pose`
  - `Dragon Piercer can cut through the torso and along the thick tail from either side`
  - `Dual Blades counter rides Timbermaw for twelve cuts`
  - `Practice lets the hunter repeat Weapon Art after recovery and clears each transient impact`
  - `Weapon marks expire independently after 1.5 simulation seconds and leave monster marks intact`
  - `Leave is available only at the Village gate during active practice`
  - `Practice allows walking far behind Timbermaw and resets damage counter after 4s idle`
- [tests/trial.test.mjs](../tests/trial.test.mjs)
  - `Fire rain locks its landing zones and only launched fireballs survive a stagger`
  - `Weak points, flash crash, sever, enrage and hunt results`
- [tests/ui-foundation.test.mjs](../tests/ui-foundation.test.mjs)
  - `Rarity helpers clamp tiers and format labels cleanly`
  - `Stat comparison computes positive, negative and neutral deltas`
  - `Item Slot, Equipment Slot, Skill Badge, Tooltip and Progress Bar render expected structure`
- [tests/village-render.test.mjs](../tests/village-render.test.mjs)
  - `Walking, click-to-walk, inspecting, opening stations and equipping never start a hunt or send combat input`
  - `Animated villagers do not enable expensive image filtering on the frame canvas`
  - `Moving pet tails and faces do not accumulate cached paths per frame`
  - `The smith strikes the billet and keeps the tongs closed through the full swing`
  - `Each hanging blade swings after impact and settles before the next strike`
  - `Villagers keep a level planted boot and fixed leg lengths while stepping and breathing`
- [tests/village.test.mjs](../tests/village.test.mjs)
  - `The spawn can open the board and all six signs match their own stations on level 2D ground`
  - `The board sign clears the roof crest and the camp sign hangs across the crossed spears`
  - `Training gate clicks include the crossbar, suspended sign and both posts`
  - `Click-to-walk steers cleanly toward a distant station and cancels on manual steering`
  - `Walking and running agree at 30, 60 and 144 Hz and come to rest at each edge`
  - `Sign projection survives DPR, canvas offsets, ultrawide, and a sudden resize`
  - `Returning through the training gate places the hunter and camera at the station`
- [tests/wyvern-art.test.mjs](../tests/wyvern-art.test.mjs)
  - `Cindercrest poses and detached armor render without changing the shared rig or hit zones`
  - `Cindercrest plants each foot in world space during steady walking, limping and retreat`
  - `Pose transition blending eases smoothly without snapping and all state visuals render cleanly`
  - `Get-up animation and upgraded roar, charge, dive, stomp and fireRain VFX render cleanly`
- [tests/wyvern-contact.test.mjs](../tests/wyvern-contact.test.mjs)
  - `Nose horn catches arrows until broken and hind leg targets follow the gait`
  - `Bite follows jaws, sweep crosses from back to front, breath narrows at its tip`
  - `Charge only strikes during the dash and never a second time during braking`
  - `Both quality settings render every attack and turn without advancing combat or leaking canvas state`
  - `Danger radar, roll-habit decay, aggressive ramp, weakened broken parts and Last Stand barrage work`
  - `Signature skills (Wing Blast, Infernal Tail, Magma Eruption, Cinder Nova) and tactical combos work`
  - `Element-matched telegraphs and charge braking skid render cleanly across quality modes and directions`

## Giao diện

Thứ tự import trực tiếp trong [styles/main.css](../src/styles/main.css)

1. [styles/base.css](../src/styles/base.css)
1. [styles/common/ink-panel.css](../src/styles/common/ink-panel.css)
1. [styles/common/game-buttons.css](../src/styles/common/game-buttons.css)
1. [styles/common/ui-foundation.css](../src/styles/common/ui-foundation.css)
1. [styles/game-frames.css](../src/styles/game-frames.css)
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
1. [styles/preparation.css](../src/styles/preparation.css)
1. [styles/hunt-intro.css](../src/styles/hunt-intro.css)
1. [styles/village.css](../src/styles/village.css)
1. [styles/shop.css](../src/styles/shop.css)

ID trong [index.html](../index.html) theo thứ tự xuất hiện

`saveWarning`, `scene`, `pic-hook`, `pic-trap`, `pic-art`, `pic-potion`, `pic-left`, `pic-right`, `title`, `crest`, `home`, `startGame`, `help`, `controls`, `settings`, `lobby`, `boardTab`, `armoryTab`, `coopTab`, `back`, `board`, `mapList`, `bossList`, `questList`, `targetName`, `placeName`, `questLoot`, `bossArt`, `targetHP`, `targetStars`, `equippedIcon`, `weaponName`, `change`, `start`, `huntFire`, `armory`, `filters`, `gearBox`, `itemBox`, `weapons`, `hunterArt`, `armName`, `primaryMove`, `secondaryMove`, `artMove`, `equip`, `coop`, `coopPanel`, `coopCreate`, `coopCode`, `coopJoin`, `coopStart`, `coopCancel`, `coopStatus`, `village`, `vBoard`, `vArmory`, `vMenu`, `vSpeech`, `vInteract`, `vAction`, `vHint`, `vDirection`, `vDialog`, `vHeading`, `vDismiss`, `vDescription`, `vTrade`, `vResume`, `vOptions`, `vBook`, `vControls`, `vSettings`, `dummyMode`, `dummy-club`, `dummy-fire`, `vExit`, `leave`, `vClose`, `shopDialog`, `shopGoldWrap`, `topCoinGrad`, `shopGold`, `shopTitle`, `shopCloseEsc`, `shopTabBuy`, `tabCoinGrad`, `shopTabSell`, `shopCategories`, `shopCapacity`, `shopGridHeading`, `shopGrid`, `shopDetailEmpty`, `shopDetailContent`, `shopDetailName`, `shopDetailMeta`, `shopDetailArt`, `shopDetailPrice`, `shopDetailStock`, `shopDetailDesc`, `shopQtyMinus`, `shopQty`, `shopQtyPlus`, `shopQtyMax`, `totalCoinGrad`, `shopTotal`, `shopConfirm`, `shopFeedback`, `vCurtain`, `vError`, `huntIntro`, `huntBanner`, `huntPortrait`, `huntCaption`, `preferences`, `settingsTitle`, `settingsBody`, `effectsTitle`, `auto`, `full`, `reduced`, `effectsStatus`, `coopLive`, `hud`, `gear`, `hunterStates`, `bossStates`, `partyHud`, `clock`, `trainingLeave`, `practiceStats`, `practiceDamage`, `practiceDps`, `practiceHits`, `practiceLast`, `sensor`, `items`, `actions`, `mainHit`, `altHit`, `art`, `artName`, `artTime`, `artLine`, `hook`, `trap`, `itemKey`, `weaponKey`, `tip`, `shade`, `wheel`, `dial`, `itemSlots`, `flashGlyph`, `stoneGlyph`, `weaponSlots`, `wheelCenter`, `wheelMode`, `wheelName`, `wheelInfo`, `controlPanel`, `controlTitle`, `controlBody`, `basics`, `vGuide`, `manual`, `bookTitle`, `closeGuide`, `bookBody`, `huntPaused`, `guideTabs`, `prevPage`, `nextPage`, `moves`, `tips`, `resumeHunt`, `result`, `verdict`, `resultTarget`, `huntLoot`, `stats`, `huntDuration`, `partCount`, `tailBadge`, `damageTotal`, `breakdown`, `combatMetrics`, `dodges`, `mounts`, `menu`, `resultExit`, `again`, `metal`, `plume`, `horn`, `wingPair`

## Tệp đầu vào

Mỗi dòng dùng 12 ký tự đầu của SHA-256 để dò thay đổi, có chuẩn hóa xuống dòng cho tệp văn bản. Chỉ quét định dạng đã khai báo ở `src/`, `server/`, `api/`, `tests/`, `tools/` và tệp cấu hình gốc đã chọn. Bỏ qua `docs/`, `node_modules/`, `dist/` và `dist-offline/`. Không đặt dữ liệu riêng tư trong các tệp nguồn được quét.

<details>
<summary>349 tệp được theo dõi</summary>

```text
bbd746e5b5c2  .gitignore
68ca3fba3b7e  .nvmrc
d2e1eb67d57d  .prettierrc.json
6699fb772eff  api/ws.js
384107623635  index.html
dc62c99dff33  package-lock.json
d0724e0b7815  package.json
35879b828aec  server/memory-store.js
347b72bcedf0  server/protocol.js
8fddc831a5b5  server/redis-store.js
67dd8788c1df  server/room-runner.js
c181f5cb4615  server/snapshot.js
5c924c2faf43  server/ws-server.js
d90507f510b8  src/assets/buttons/primary.svg
6408da5b9981  src/assets/buttons/secondary.svg
657961e80b42  src/assets/fonts/OFL-ADLaM-Display.txt
65ca17f235e1  src/assets/fonts/OFL-Google-Sans.txt
cc36c3c6cba0  src/assets/fonts/adlam-display.ttf
6dc293df4966  src/assets/fonts/google-sans-italic.woff2
70ed13275972  src/assets/fonts/google-sans-normal.woff2
1d5382a5a166  src/assets/frames/divider.svg
ef777e2f9415  src/assets/frames/fire.svg
ea602cac74db  src/assets/frames/forest.svg
522c17c804f8  src/assets/frames/heading.svg
81b4a748a7d7  src/assets/frames/map.svg
981463128423  src/assets/frames/panel.svg
feb62277c049  src/assets/frames/ribbon.svg
16dd9f60b995  src/assets/frames/sigil.svg
ad345077e62d  src/assets/frames/star.svg
864c9b0590c0  src/assets/game-icon.png
c1a49ba06607  src/assets/shop/card-parchment.svg
a3c249151b62  src/assets/shop/card-selected.svg
3eca9a087e5e  src/assets/shop/cat-active.svg
742a86e45d93  src/assets/shop/cat-idle.svg
75376633ec78  src/assets/shop/cta-buy.svg
98f3477cc74c  src/assets/shop/cta-sell.svg
230838fe9722  src/assets/shop/gold-tag.svg
790625716c5d  src/assets/shop/header-leather.svg
a790ea22e9df  src/assets/shop/panel-header.svg
8c8895940c95  src/assets/shop/panel-leather.svg
b7609db398fa  src/assets/shop/panel-parchment.svg
122913335333  src/assets/shop/panel-rope.svg
681fc1ba986d  src/assets/shop/panel-wood.svg
9ca8264a2b9d  src/assets/shop/portrait-frame.svg
0320de1be299  src/assets/shop/pouch-plaque.svg
96cba7c7cfb8  src/assets/shop/sign-shop.svg
6c48e8fb876c  src/assets/shop/stall-backdrop.svg
74cd8bc5d11e  src/assets/shop/tab-active.svg
6ea56d36b39a  src/assets/shop/tab-idle.svg
587e0c05515a  src/assets/shop/tex-leather.svg
29304acf33b3  src/assets/shop/tex-parchment.svg
a06a34f07396  src/assets/shop/tex-wood.svg
bca7a83e0a02  src/assets/sprite-source/fire-rain-fireball.json
f350fc333dca  src/assets/sprite-source/fire-rain-fireball.png
c3cf8a132bc4  src/assets/sprites/fire-rain-fireball.sprite.js
f720e438628e  src/assets/village/cliff.webp
159edb80fb79  src/assets/village/craft.webp
bb8b830bbe29  src/assets/village/folk.webp
08b6f5566391  src/assets/village/forgeArm.webp
51041d9ae111  src/assets/village/forgeKit.webp
9468001e82e5  src/assets/village/grove.webp
e327613c27f4  src/assets/village/guild.webp
2aa67d600c23  src/assets/village/locals.webp
45ea44c564cf  src/assets/village/road.webp
4ab405c541a3  src/assets/village/smithTools.webp
65b2510e4826  src/assets/village/streetKit.webp
49342e168d28  src/assets/village/trainingGate.webp
a15b4d7a5577  src/assets/village/valley.webp
33087ed7d911  src/assets/village/villageGear.webp
3fd131f79a99  src/bosses/actions.js
f51b95008998  src/bosses/behavior.js
6e5d6196a5a3  src/bosses/controller.js
a01111444b9f  src/bosses/dummy-art.js
8828833017f9  src/bosses/dummy-impact.js
dc042097842d  src/bosses/dummy.js
20ea966eb026  src/bosses/moves.js
6a4042930ac9  src/bosses/patterns.js
fb709c59b5b8  src/bosses/phases.js
2c679e6bab86  src/bosses/point.js
6aee235e8d02  src/bosses/registry.js
b361e269e087  src/bosses/targeting.js
cd3e7bdc2e69  src/bosses/views.js
a1443b5844b1  src/combat/attributes.ts
6dbcbe676837  src/combat/bow.js
ec5a91118109  src/combat/buildup.js
194144f0c433  src/combat/damage.js
4b79f96ea922  src/combat/meteor.js
7843d7dee2c9  src/combat/parts.js
a14ac23f590a  src/combat/ranged.js
8de263b398df  src/combat/rules.ts
e1589ae3c137  src/combat/status.js
e968eb754836  src/combat/weapons.js
0162fadbe52c  src/combat/zones.js
f6a4b98e5384  src/content/armor.ts
4e6c4374f26d  src/content/armory.ts
66b6f97e70b7  src/content/attributes.ts
a126d21b259d  src/content/balance.ts
13b369c909bf  src/content/catalog.ts
ec949d8ffabe  src/content/cindercrest.ts
b1a5bfba8dd0  src/content/core/registry.ts
c517cff93d7a  src/content/core/validation.ts
2bdf4b2a4033  src/content/elements.ts
907217ce8841  src/content/encounter-types.ts
7c7794e780d1  src/content/encounters.ts
876f26fdf72a  src/content/hunter-actions.ts
d864f352fd76  src/content/items/definitions.ts
2b340159e3f1  src/content/items/index.ts
5f739d94f922  src/content/maps/falling-objects.ts
9514c5063eef  src/content/maps/verdant-hollow.ts
fd1ec2a6141c  src/content/monsters/cindercrest-wyvern/attacks.ts
a8497dd87a57  src/content/monsters/cindercrest-wyvern/definition.ts
e4fcccbfdd33  src/content/monsters/cindercrest-wyvern/parts.ts
667252aa0a4a  src/content/monsters/conditions.ts
18202e16f6e8  src/content/phase-rules.ts
7c525c6638e4  src/content/quests/definitions.ts
6185c7047fed  src/content/recipes/definitions.ts
e8f89cba91fa  src/content/rewards/definitions.ts
195390ab45e8  src/content/training.ts
9ba6319a08de  src/content/verdant.ts
78e489505984  src/content/village.ts
a6db02944166  src/content/weapons.ts
98d58c65063c  src/content/weapons/bow.ts
e067c041d9a4  src/content/weapons/charge-blade.ts
d301cd2dc946  src/content/weapons/dual-blades.ts
5f623380212d  src/content/weapons/equipment.ts
59da70642228  src/content/weapons/great-sword.ts
4a6f899a689b  src/content/weapons/hammer.ts
56992e5214d7  src/content/weapons/long-sword.ts
90dda2eee8d1  src/core/canvas.js
7f8073b585bb  src/core/colors.js
0e10a4e20ae8  src/core/handlers.js
0ac7c3bf9204  src/core/math.ts
43f54f9434e2  src/core/viewport.js
3b01cf6d3a61  src/effects/arrows.js
437a86de48cd  src/effects/bow.js
af898e2af64b  src/effects/charge.js
14960c0a3824  src/effects/chargeblade.js
236612b6a821  src/effects/conditions.js
483bed3a756e  src/effects/dragon.js
ae5d659b1e00  src/effects/draw.js
852bd63c0e56  src/effects/dualblades.js
97ac6d6a4eb2  src/effects/feedback.js
1ce12135b3d8  src/effects/greatsword.js
e636240dcd2c  src/effects/hammer.js
9a517c956954  src/effects/hunter-extras.js
0b309c6531b1  src/effects/longsword.js
33ed91d36809  src/effects/sprite-art.js
c344d3cd37c8  src/effects/sprite-frames.js
96bac9acc2b2  src/effects/warnings.js
41e9ffeb6775  src/game/actors.ts
0b2f47f1c36b  src/game/arena.js
dfc7c1fdd6c2  src/game/boss-state.ts
d5011d2f5edd  src/game/browser-step.js
58e787e54d01  src/game/check-geometry.js
497ead55aa3f  src/game/content-check.js
942f29eb33a7  src/game/diagnostics.ts
e4d555418779  src/game/encounter.js
085c221ff08a  src/game/finish.js
b9e41035fcd0  src/game/gear.ts
8fa661175ccb  src/game/hunt.js
436af7abbaf5  src/game/inventory.ts
4fd80463a673  src/game/loop.js
35d49dc52825  src/game/match.js
3a35a586996e  src/game/party-match.js
84a2df113091  src/game/profile.ts
60e652483171  src/game/quests.ts
c2d66de41342  src/game/save.ts
5cacaaa838af  src/game/save/local-storage.ts
4f3a24ed3c4a  src/game/save/migrations.ts
eebb7298d04b  src/game/save/provider.ts
98a3294ae934  src/game/save/save-service.ts
25b4daec9b7e  src/game/save/validation.ts
b29e1d37e1da  src/game/settings.ts
51f987e37273  src/game/simulation.js
372eba6088e1  src/game/solo.ts
2a0b892961b0  src/game/state.js
79ab2b4ad3c3  src/game/training.js
1b8dc0f25bd7  src/game/village.js
14186bd55505  src/hunter/actions.js
0055a56b07ee  src/hunter/armor.js
61aaa704a8d2  src/hunter/controller.js
52daa0d6a6d2  src/hunter/draw.js
120c1659dbd5  src/hunter/equipment.js
9c5119ebec9d  src/hunter/field-items.js
d1b87e236e1e  src/hunter/motion.js
6a1af66dfb09  src/hunter/sprint.js
818d23085254  src/input/bindings.js
ea0e8b8470bf  src/input/buffer.js
f6041600c99a  src/input/commands.js
a70798bc7fac  src/input/pointer.js
095582505109  src/main.ts
7313445d2ee7  src/online/client.js
75335ebacb0e  src/online/playback.js
54663ca6b0ec  src/online/prediction.js
a070ca2e74d7  src/scenes/battle.js
ea4d7d018643  src/scenes/sprite-preview.js
7f29682d3598  src/scenes/title.js
2f0b68e034d4  src/scenes/village.js
b97af16e1af1  src/styles/base.css
8b2fb24dca3f  src/styles/combat.css
2acea40142ee  src/styles/common/game-buttons.css
d59bdc8063e4  src/styles/common/ink-panel.css
cb66fa3b2317  src/styles/common/ui-foundation.css
0fc151d09dfe  src/styles/coop.css
0fba8c6bef1b  src/styles/game-frames.css
415eb647cf33  src/styles/guide.css
15183bf25a18  src/styles/hunt-intro.css
a660c7e6f0db  src/styles/layout.css
3a568465c6ee  src/styles/main.css
ef6a67d482e0  src/styles/preparation.css
048ac0ca52e9  src/styles/results.css
3c54e101e53f  src/styles/shop.css
9d51d4549e15  src/styles/theme.css
4eaa9bc4f680  src/styles/title.css
6eeafde570a4  src/styles/toolbar.css
8659dd3e33ac  src/styles/village.css
03a78d4cdd64  src/styles/weapons.css
2b3feb9321fd  src/styles/wheel.css
7567ee91be22  src/ui/armory-art.js
0ad8ee2d6afc  src/ui/components.js
088e68ad12fe  src/ui/conditions.js
b31fe8d3e399  src/ui/debug-overlay.js
9691b81a1919  src/ui/gear.js
82d593ac3d60  src/ui/guide.js
37f6a59cb4ae  src/ui/hud.js
248086043200  src/ui/hunt-intro.js
79a5ef7c36df  src/ui/hunter-board.js
9cbce031812e  src/ui/icons.js
47803b398a92  src/ui/item-icons.js
e59070c6db89  src/ui/loadout.js
8b705267d42e  src/ui/menu-motion.js
e5d8fe02d270  src/ui/menus.js
723399f778d9  src/ui/navigation.js
88bcbaa0a7ce  src/ui/notifications.js
271708b7852c  src/ui/panels.js
d8b0b886fab6  src/ui/party-hud.js
ae8598821273  src/ui/primitives.js
d4a31c9dc0d9  src/ui/quest-board.js
43e307d42f79  src/ui/radar.js
066549b9989a  src/ui/results.js
8e7c24a09e8b  src/ui/shop.js
b971eef48329  src/ui/supplies.js
9b4d0521f805  src/ui/trade.js
1b4b318c598e  src/ui/village.js
6e93c1af657d  src/ui/wheel.js
1c540884589e  src/village/camera.ts
2d4531938fa6  src/village/model.ts
6f0faf4c3b72  src/weapons/appearance.js
0653c31552e7  src/weapons/glow.js
2aa61c39e861  src/weapons/model.js
4b2ba717b1ca  src/world/arenas/training/training.js
0545bef6e4d4  src/world/arenas/verdant/forest-title.js
bc3a2238fb77  src/world/arenas/verdant/forest.js
4fdcadf9d55d  src/world/arenas/verdant/objects.js
4ed73d279fae  src/world/arenas/verdant/verdant.js
6d1624dbf537  src/world/overlook-terrain.js
f0e2ba908b06  src/world/overlook.js
3ccb350b3f9c  src/world/shared/atmosphere.js
7f02733afebe  src/world/shared/environment-view.js
52bd8cd47610  src/world/shared/hazards.js
ffe9c3447988  src/world/shared/trap.js
e51c93deabd2  src/world/village.js
7b19db9fc2a5  src/world/village/art.js
1e30ac80f667  src/world/village/fire.js
b4b3b794576a  src/world/village/land.js
959c28039f3d  src/world/village/life.js
5534deb8199d  src/world/village/market.js
801c8e618822  src/world/village/outskirts.js
73476e1d7a55  src/world/village/pets.js
1967552923df  src/world/village/sky.js
8835f80badaa  src/world/village/smith.js
f36955a14941  src/wyvern/actor.ts
197088f16672  src/wyvern/anatomy.js
1b4c0b591f0c  src/wyvern/brain.js
43322e732bd7  src/wyvern/carapace.js
2305734e7230  src/wyvern/contact.js
5daee41dd85c  src/wyvern/controller.js
6c80e702605c  src/wyvern/draw.js
55c7303d049b  src/wyvern/flames.js
710d3fda6b94  src/wyvern/gait.js
6468f8fadef5  src/wyvern/head.js
8f88b26ca53b  src/wyvern/patterns.ts
51c86b15b850  src/wyvern/skeleton.js
841da3d58d75  src/wyvern/skill-art.js
61997661a18a  src/wyvern/skills/bite.js
bd346cb48f1c  src/wyvern/skills/charge.js
da587583ddd8  src/wyvern/skills/cinderNova.js
fa44ea13bb99  src/wyvern/skills/dive.js
5eb79f8bcfba  src/wyvern/skills/fire.js
a7e113d29f3e  src/wyvern/skills/fireRain.js
db3c2257aedd  src/wyvern/skills/infernalTail.js
0c1d53c927ad  src/wyvern/skills/magmaEruption.js
77e52a36205f  src/wyvern/skills/roar.js
939f51193c33  src/wyvern/skills/stomp.js
6af02b49aaf0  src/wyvern/skills/tail.js
c877058ca0ff  src/wyvern/skills/wingBlast.js
20b9ef7fb0aa  src/wyvern/view.js
80d328d1324c  src/wyvern/wing.js
34122186ca10  tests/attributes.test.mjs
338858919574  tests/bow.test.mjs
b9531dc846bd  tests/chargeblade.test.mjs
c91f87db45cd  tests/conditions.test.mjs
95c464b3008d  tests/content.test.mjs
1926122a72c7  tests/controls.test.mjs
f00a1daa8a8c  tests/coop-ws.test.mjs
9f6be99c70d2  tests/diagnostics.test.mjs
79d479e38f71  tests/dualblades.test.mjs
bcc868a9ac5c  tests/encounters.test.mjs
638c546f4ba9  tests/exercise.test.mjs
d9c77cbfa6e8  tests/fuzz.test.mjs
69a5ec3d8556  tests/gait.test.mjs
8d8c2c958648  tests/graphics.test.mjs
82174341f917  tests/greatsword.test.mjs
cbbc2e27f4a2  tests/hammer.test.mjs
456c80e463dd  tests/headless-match.test.mjs
bb6664950dd2  tests/items.test.mjs
f1ec5f208b2d  tests/longsword.test.mjs
20bb865b5310  tests/modules.test.mjs
fb1f69f5a785  tests/party.test.mjs
cf16440f9dcf  tests/playback.test.mjs
c25f6165a160  tests/prediction.test.mjs
5728d07664ab  tests/progression.test.mjs
97ab4f1a1e1d  tests/quests.test.mjs
888443e9ce97  tests/rig-check.test.mjs
509753b05b72  tests/rules.test.mjs
338730775b66  tests/shop.test.mjs
347da78f1f65  tests/solo.test.mjs
8b7a4573c293  tests/sprites.test.mjs
b85addbe9bb5  tests/stabilization.test.mjs
bd59e2b71258  tests/support/setup.mjs
d2350b294a84  tests/support/surface.mjs
d64dc2c34f2e  tests/title-overlook.test.mjs
693cb60a01a0  tests/training.test.mjs
f8d2ec5e8e66  tests/trial.test.mjs
db5c63e8ca06  tests/ui-foundation.test.mjs
1b5ec39e768f  tests/village-render.test.mjs
89fe03f29431  tests/village.test.mjs
ef4d02ad7b61  tests/wyvern-art.test.mjs
faa8bec68b1c  tests/wyvern-contact.test.mjs
5ef08aa78618  tools/check-balance.mjs
c41914a2792e  tools/check-content.mjs
22cf91a0d90c  tools/code-map.mjs
5cf20635dbb5  tools/dev-coop.mjs
efb062f3ff83  tools/import-sprite.mjs
8cf4a9f49139  tools/offline.mjs
a95e70b0809b  tsconfig.browser.json
d75fdeef58b1  tsconfig.json
9020e5b6dd09  vercel.json
f1ef892d147a  vite.config.ts
```

</details>
