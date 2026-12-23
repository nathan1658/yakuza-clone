# 古惑仔：銅鑼灣之龍 — Architecture

A 3D action RPG set in 1990s Causeway Bay (銅鑼灣). Yakuza-style: free roam through dense neon streets, seamless street brawls, and heat actions.

Stack: **Vite 8 · TypeScript 7 (strict) · Three.js 0.186 · Rapier 3D 0.21 (compat) · Web Audio (fully procedural, no asset files)**.

The single source of truth for every cross-module API is **`src/core/types.ts`**. Read it fully before writing code.

---

## 1. Module map and ownership

| Dir | Owner | Entry class (constructor) | Implements |
|---|---|---|---|
| `src/core/` | Core | `GameEngine(container, input, physics)`, `InputManager(container)`, `PhysicsWorld.create()` (async static), `CameraRig(ctx)`, `SaveSystem(ctx)` | IEngine, IInputManager, IPhysicsWorld, ICameraRig+GameSystem, ISaveSystem+GameSystem |
| `src/core/types.ts`, `math.ts`, `EventBus.ts`, `InteractionRegistry.ts`, `GameInstance.ts`, `src/state/`, `src/main.ts` | Lead (integration) | – | – |
| `src/entities/` | Entities | `EntityManager(ctx)` | IEntityManager+GameSystem |
| `src/world/` | World & Graphics | `World(ctx)`; `world/rendering/PostProcessing` | IWorld+GameSystem, IRenderPipeline |
| `src/combat/` | Combat | `CombatSystem(ctx)` | ICombatSystem+GameSystem |
| `src/narrative/` | Narrative | `Narrative(ctx)` | INarrative+GameSystem |
| `src/ui/` | UI | `UIManager(ctx, uiRoot)` | IUIManager+GameSystem |
| `src/inventory/` | UI | `Inventory(ctx)` | IInventory+GameSystem |
| `src/assets/audio/` | Audio | `AudioSystem(ctx)` | IAudioSystem+GameSystem |

Each module may create any number of internal files inside its own directory.

## 2. Hard rules

1. **Talk through `ctx` interfaces and the EventBus only.** Never import a concrete class from another module's directory. Importing *types* and the runtime helpers exported by `src/core/types.ts` (`CG`, `interactionGroups`, `FIXED_DT`, `ZONE_NAMES`) and by `src/core/math.ts` (`clamp`, `lerp`, `ease`, `damp`, `wrapAngle`, `lerpAngle`, `yawTo`, `turnTowards`, `TAU`) is fine. `GameInstance.ts` is the only exception.
2. **Constructors only store `ctx`.** All wiring happens in `init()`. In `init()` you may use only the systems earlier in the init order:
   `save → audio → ui → cameraRig → world → entities → interactions → inventory → combat → narrative`.
   Touch anything later lazily: in the first `update()` or in an event handler.
3. **Update order** (lateUpdate runs in the same order):
   `narrative → entities → interactions → combat → world → cameraRig → audio → ui → save`.
   The camera moves in `lateUpdate`. Audio listener placement and UI screen-space projection also go in `lateUpdate`.
4. **New events use module augmentation.** Declare them from your own directory instead of editing `types.ts`:
   ```ts
   declare module '../core/types' { interface GameEvents { 'combat:whatever': { n: number } } }
   ```
5. **`verbatimModuleSyntax` is on.** Use `import type` for type-only imports.
   - Three.js addons come from `three/addons/...`.
   - Rapier: `import RAPIER from '@dimforge/rapier3d-compat'`.
6. **`strict`, `noUnusedLocals` and `noUnusedParameters` are on.** Prefix intentionally unused parameters with `_`.
7. **Gameplay uses `time.dt`** (scaled, so bullet time works). UI tweens, camera easing and audio use `time.realDt`.
8. **No asset files.** All meshes, textures (canvas), shaders and audio are procedural. The only external resource is the Google Fonts CSS in `index.html` (Noto Sans TC / Noto Serif TC).
9. **Performance budget:** 60 fps at 1080p on an M1-class laptop.
   - Target fewer than 600 draw calls. Merge static geometry by material and instance repeated props.
   - Allow at most about 12 dynamic shadow casters near the player.
   - Don't allocate in hot loops. Reuse scratch `Vector3`s.
10. **All player-facing text is Traditional Chinese, written as colloquial Cantonese (廣東話口語).** Use English only for small glosses and subtitles, and only where the interface allows (`gloss`, `nameEn`).
11. **Tests:** pure logic gets vitest tests next to the code (`*.test.ts`, node environment, no DOM or WebGL).
12. **Debug:** in dev, `window.__game` is the `GameContext`. URL flags:
    - `?debug`
    - `?skipIntro` skips the title and intro cutscene.
    - `?chapter=N` starts at chapter N.
    - `?god` makes the player take no damage.

## 3. Game state machine (`src/state/GameStateMachine.ts`)

```
boot ──► title ──► cutscene ◄──► dialogue ◄──► freeRoam ◄──► combat ◄──► heatAction
                      │             │  ▲          │  ▲         │  ▲
                      ▼             ▼  │          ▼  │         ▼  │
                   credits         shop ────────► menu ◄───────┘  gameOver
```

| from | legal `to` |
|---|---|
| boot | title, freeRoam, cutscene |
| title | cutscene, freeRoam, dialogue |
| freeRoam | dialogue, combat, cutscene, menu, shop |
| dialogue | freeRoam, combat, cutscene, shop, dialogue |
| cutscene | freeRoam, combat, dialogue, credits, cutscene |
| combat | heatAction, freeRoam, gameOver, cutscene, dialogue, menu |
| heatAction | combat, freeRoam, cutscene, gameOver |
| menu | freeRoam, combat, title |
| shop | freeRoam, dialogue |
| gameOver | title, freeRoam, cutscene |
| credits | title, freeRoam |

- `engine.paused = true` in `menu` and `shop`. That is the whole difference between those two modes and the rest.
- Any transition **into `title`** (except the first one from boot) triggers `location.reload()`, so returning to the title is a clean restart.
- Modes are **not** adventure/battle subclasses. Every system updates every frame and asks `ctx.state.is(...)` for what it needs. Examples:
  - Enemy brains tick only in `combat`.
  - PlayerController reads input only in `freeRoam` and `combat`.
  - The camera switches mode on `state:changed`.

## 4. App flow (GameInstance)

```
boot:      create ctx → init systems (loading screen) → engine.start()
title:     ui.showTitleScreen() → audio.unlock()
           new      → save.resetAll() → narrative.startNewGame()
           continue → save.load()     → narrative.continueGame()
death:     combat emits 'player:died' → state 'gameOver' → ui.showGameOver()
           retry    → save.load() → narrative.continueGame()   (autosave precedes story fights)
           title    → state 'title' → reload
```

## 5. World layout (metres, north = −Z, east = +X)

```
                 z=-175 ~~~~~~~~~~~~ HARBOUR (water, sampans, floating restaurant) ~~~~~~~~~~
                 z=-150 ══════ 避風塘 Typhoon Shelter promenade  x ∈ [-150, 60] ══════════
                                   │ path / footbridge
          x=-72..-56               │
          波斯富街 Percy Street     │   (dai pai dong alleys branch east/west)
          z ∈ [-130, 0]            │
 z=0  ═════════════════════════ 軒尼詩道 Hennessy Road (tram rails z≈12) ════════════════════
 z=24 ══════════════════════════════════════════════════════╦══ 崇光 Sogo crossing x∈[50,110]
                                                              ║  Sogo building x∈[60,140], z∈[24,80]
                                                              ║  plaza / boss arena x∈[60,110], z∈[24,44]
```

## 6. Story (Traditional Chinese, Cantonese)

The main story is one ordered table of beats, `src/narrative/story/beats.ts`. Markers, quest stages, unlocks, chapter skips and saves all come from it.

**Cast**
- 陳浩南 (player)
- 山雞 (sworn brother; fights at your side in chapter 4)
- 鬼仔輝 (little brother; the mole)
- 蝦叔 (old fisherman at the typhoon shelter; teaches 詠春)
- 魚蛋嬸 (curry fishball vendor; teaches 洪拳)
- 大佬B (the boss 烏鴉 is after)
- 笑面虎 (東星 lieutenant)
- 烏鴉 (東星's mad dog, the final boss)

**Chapters**
1. **第一章「波斯富街」**: 浩南 meets 山雞; the alley brawl teaches the basics; 魚蛋嬸 is safe.
2. **第二章「避風塘」**: the promenade ambush led by 笑面虎; 蝦叔 tells what 烏鴉 plans and teaches 詠春.
3. **第三章「內鬼」**: somebody sold them out. Rescue 山雞, beat 笑面虎 for the name, then face 鬼仔輝 at the water. The player decides what happens to him, and the ending remembers.
4. **第四章「崇光對決」**: two against the crossing with 山雞, then 烏鴉 in the plaza: three phases (tables, hyper armour, QTE finisher). Ending, credits, free roam.

**Substories**
- 「魚蛋佬嘅債」: debt collectors at a hawker's stall.
- 「失落嘅BB機」: find a lost pager and its owner.
- 「陳導唔夠人」: stand in for a stuntman on a film set.
- 「魚蛋嬸嘅手勢」: spar with 魚蛋嬸 and learn 洪拳.
- 「莉莉嘅咪」: karaoke with 莉莉, a rhythm game.
- 「冰室外賣」: three cups of milk tea across town before they go cold, without running into anybody.
- 「波子失蹤記」: find the newsstand's cat, walk up slowly, feed him, and he follows you home.
- 「老公去咗邊」: tail a jumpy husband down to the harbour and see what he does there every night.
- 「十賭九騙」: 魚蝦蟹 with 骰王明; watch his sleeve and grab his hand, then deal with his two friends.
- 「影低霓虹」: three pictures of a disappearing city through an old SLR: a sign, a moving tram, a junk.
- 「海旁擂台」: three bouts in a rope ring on the promenade, the last against 鐵膝阿泰 (Muay Thai).

How a substory is put together (`src/narrative/`):
- **Scripts** (`scripts/substory*.ts`) hold only words, choices and effects. A conversation's end tag says what follows; `story/sideQuests.ts` maps the tag to a flow.
- **Flows** (`story/sideQuests.ts`) are one story task each, written with the steps of `story/Run.ts`: `scene`, `talk`, `fight`, `job`. They leave the quest where a reload can pick it up again.
- **Jobs** (`runtime/Activities.ts`) are what the player does in free roam between the talking: `Delivery`, `Tail`. A job has markers, an `update(dt)` that returns its result, and an `end()` that puts the world back. It only runs in `freeRoam`, so the pause menu stops the clock, and a load ends it.
- **Scenes** (`cutscene/sideScenes.ts`) are staged with `cutscene/staging.ts`, from where people really stand.
- **Tables and lenses** (`src/ui/modal/DiceStall.ts`, `PhotoFinder.ts`) return a promise with the result, like the karaoke game. Their rules are pure functions in `src/ui/logic/`.
- `test/fakeGame.ts` is a headless game for testing all of it, with the real street plan.

**Anywhere in 東星 territory:** random street encounters, with a cooldown. **Taxis** (的士) jump between districts.

## 7. Combat at a glance (`src/combat/`)

- **Styles** (`styles.ts`): 街頭 / 詠春 / 洪拳 are data: strings, finishers, speed, damage taken, parry window.
- **Parry**: guard pressed just before the blow lands. The attacker staggers and the next blow counts for more.
- **Heat actions** (`heatTable.ts`): `selectHeatAction` picks one from the situation (weapon in hand, wall behind him, down, blade drawn, 山雞 near, style learnt).
- **修為** (`Progression.ts`): experience from fights buys skills; the total decides the rank.
- **Report card** (`fightStats.ts`): time, combo, damage taken, parries and heat actions make a rank C–S.
- **Mercy** (`mercyFor` in `rules.ts`): each loss to the same fight takes 15% off its enemies' damage, down to 55%. Never on 紅棍 (hard).

## 8. Playtests (`tools/playtest/`)

Unit tests cover the rules; these play the real game in headless Chromium. Both take over the game loop, so runs don't depend on how fast the machine draws. Playwright has to be resolvable (`NODE_PATH=$(npm root -g)` for a global install) and the dev server running.

- `story.mjs <chapter 1-4> <out> [choice] [--skip] [--hd] [--side=sub_film]`: a bot walks to each trigger, reads every line, fights with real key presses and photographs the lot. `--side` plays a substory instead; all eleven work. It fails when the story stops moving or the page logs an error.
- `jobs.mjs`: how that bot finds its way on foot, stalks a cat, tails a man, watches a dealer's hands and frames a picture.
- `harness.mjs`: `launch()` and `open(browser, query)` for one-off scripts (`step`, `press`, `eval`, `shot`).
- `screenshots.mjs`: remakes `docs/screenshots/`.
