# Backlog v3 (plan: `PLAN-v3.md`)

Agents: **GP** = `general-purpose` · **BE** = `voltagent-dev-exp:build-engineer` · **VUE** = `voltagent-lang:vue-expert` · **TS** = `voltagent-lang:typescript-pro`
· **RS** = `voltagent-research:search-specialist` (read-only + web; its findings go to *Verified facts*)

Each task: model · agent · scope · deps · **accept** (the advisor runs it).
Paste into every worker prompt the relevant sections of `.claude/skills/mapcraft-dev/project.md` (Contracts, Datapack
conventions, Minecraft 26.3 facts, Gotchas) and the *Verified facts* of the state file.

Shorthands used in the accept lines (run from the repo root, `2>&1 | tail -40`):
- **FUNC** = `BOOT_WAIT='TESTS:DONE' bash scripts/boot-test.sh datapack datapack-editor tests/boot/mapcraft-tests` → ends with `boot OK`,
  no `FAIL:`, and `grep -c 'PASS:' .cache/run/server.log` ≥ the baseline (**24**, from V1.2) + the cases added since. Before T2.2:
  `… datapack tests/boot/mapcraft-tests`. Before T1.3 is done: without `BOOT_WAIT`.
- **RUNTIME** = `BOOT_WAIT='RUNTIME:DONE' bash scripts/boot-test.sh datapack tests/boot/runtime-tests` → `boot OK` and only `PASS:` lines.
- **SAMPLE** = `node scripts/gen-sample.ts && bash scripts/boot-test.sh datapack datapack-editor .cache/sample/datapack .cache/sample/editor-datapack`
  (before T4.1: `… datapack .cache/sample/datapack`).
- **TEST** = `pnpm test` · **LINT** = `pnpm lint` · **BUILD** = `pnpm --filter @mapcraft/app build` (one at a time) · **CARGO** = `cargo check --manifest-path app/src-tauri/Cargo.toml`.
- Parallel boot tests need distinct `BOOT_RUN=<task id>` (log in `.cache/run/<task id>/server.log`).

Every UI or in-game behavior that no check can prove goes to *User TODOs* with the `TESTING.md` step that T7.1 writes.
Every user-facing string goes in both `en-US` and `fr-FR`.
Where `project.md` still describes Quasar (*UI conventions*, `$q` usage, "keep the Quasar style"), `PLAN-v3.md` D15–D17 win.
From Phase 6 on, no task adds a new Quasar usage.

**Datapack tasks (Phases 2–5):** paste the *Reference material* section of `PLAN-v3.md` into the prompt and point the
worker at the matching `test_datapack/` files from its table. Tell the worker: read them to understand the technique,
**never copy code, names, layouts or texts** (PolyForm Shield license), and report in `FACTS` what it learned. The advisor
rejects a diff that reproduces Axis code or naming (compare suspicious functions with `test_datapack/` before accepting).

---

## Phase 1: Verify

**V1.1 Verify 26.3 facts**: **done on 2026-11-28** (planning session) · no worker
At state creation, mark it `done` (model "planning", commit "-") and copy the whole *Verified facts (Phase 1)* section of
`PLAN-v3.md` into the state file's *Verified facts*. Paste the relevant lines into every datapack worker prompt.

**V1.2 Baseline**: **done on 2026-11-28** · no worker
Mark it `done`. Baseline on `v3` @ 698592f: FUNC **24 `PASS:`**, 0 `FAIL:`; SAMPLE green (utility skipped); TEST **69 tests / 22 files**.

**T1.3 Boot test can wait for ticks**: sonnet · BE · scope: `scripts/boot-test.sh tests/boot/wait/ tests/boot/mapcraft-tests/` · deps: none
Today the script stops the server as soon as `Done (` appears, so no tick runs after load. Add `BOOT_WAIT=<regex>`
(environment variable, optional): after `Done (`, keep the server running until `server.log` matches the regex, then
stop as usual; after 120 s without a match, print `FAIL: timeout waiting for <regex>` and exit 1. Without `BOOT_WAIT`,
behavior is unchanged. Self-test pack `tests/boot/wait/` (format `[121,0]`): its load function runs
`schedule function w:done 60t`, and `w:done` says `WAIT:DONE`. In `tests/boot/mapcraft-tests`, end `t:run` with
`schedule function t:done 100t`, where `t:done` says `TESTS:DONE` (async cases added later print their `PASS:` before it).
**Accept:** `BOOT_WAIT='WAIT:DONE' bash scripts/boot-test.sh tests/boot/wait` exits 0 and the log contains `WAIT:DONE`;
`bash scripts/boot-test.sh tests/boot/ok` exits 0 and `bash scripts/boot-test.sh tests/boot/broken` exits 1 (unchanged);
FUNC (24 `PASS:` and `TESTS:DONE` in the log).

---

## Phase 2: Datapack split

**T2.1 Classify runtime vs editor**: sonnet · GP · scope: `docs/design/datapack-split.md` · deps: T1.3
Table of every folder and loose file under `datapack/data/mapcraft/function/` (and `advancement/`, `predicate/`, tags, `install/`): **runtime** (needed by a published map: trigger, music, cutscene playback, player position/id, math…), **editor** (cursor, selection, fill, copy, paintbrush, gui, tools…) or **both**. Evidence column: who calls it (`grep -rn "function mapcraft:<path>"` in `datapack/`, in `app/src/core/gen/*.ts` and in `tests/`). Scoreboards and storages: which side creates them. End with the move list and the calls that cross the boundary.
**Accept:** the file lists every entry of `ls datapack/data/mapcraft/function/built_in` and `ls datapack/data/mapcraft/function`; no row without evidence.

**T2.2 Split the datapack**: sonnet · GP · scope: `datapack/ datapack-editor/ tests/boot/mapcraft-tests/` · deps: T2.1
Create `datapack-editor/` (same `pack.mcmeta` format as `datapack/`, description "Mapcraft editor", namespace `mapcraft_editor`, its own `load`/`tick` function tags with `"replace": false`, `spyglass.json`). Move every **editor** entry from T2.1, rename its calls to `mapcraft_editor:`. The runtime may never call `mapcraft_editor:`; an editor function may call `mapcraft:`. Shared scoreboards are created by the runtime load. The editor tick keeps the per-player model (`MC_PlayerID`). Update `tests/boot/mapcraft-tests` to the new paths without weakening any case.
**Accept:** `bash scripts/boot-test.sh datapack` → `boot OK`; FUNC (PASS count = baseline); `! grep -rqE "mapcraft_editor:" datapack/data`.

**T2.3 Embed, install, export, CI**: sonnet · TS · scope: `scripts/build-packs.ts app/src/core/packs.ts app/src/core/packs.test.ts app/src/core/export.ts app/src/core/export.test.ts app/src/world.ts app/src-tauri/tauri.conf.json .github/workflows/boot.yml .gitignore` · deps: T2.2
`build-packs.ts` also zips `datapack-editor/` → `app/src-tauri/resources/datapack-editor.zip` (add it to `bundle.resources`). `installPacks` installs it into `<map>/datapacks/mapcraft-editor/` with the jar's formats, and the reset path of `installWorld` wipes it like the runtime pack. `selectFiles` excludes every path under `datapacks/mapcraft-editor/` and `datapacks/mapcraft-editor-data/` (D9). `boot.yml` boots `datapack datapack-editor`. Tests for install paths and the export filter.
**Accept:** TEST; `node scripts/build-packs.ts && ls app/src-tauri/resources/datapack-editor.zip`; CARGO.

**T2.4 Runtime cleanup guard**: sonnet · GP · scope: `datapack/ datapack-editor/ tests/boot/runtime-tests/ tests/boot/mapcraft-tests/` · deps: T2.2
D7: the editor tick stores the game time in `#editor_tick mapcraft.state` each tick. A runtime function scheduled every 40 ticks kills `@e[tag=mapcraft.editor]` when the game time minus `#editor_tick` is over 40 (or the score is unset). Every entity the editor pack summons gets tag `mapcraft.editor` (update the existing summons). New harness `tests/boot/runtime-tests/` (same `PASS:`/`FAIL:` style as `mapcraft-tests`, chunks (0,0)/(1,0), forceloaded): summon a tagged `block_display` (`block_state:"minecraft:white_concrete"`), `schedule` a check 60 ticks later that it is gone, then say `RUNTIME:DONE`. Add an async case to `mapcraft-tests` (before `TESTS:DONE`): with the editor pack loaded, the tagged entity survives 60 ticks.
**Accept:** RUNTIME; FUNC (baseline + 1).

---

## Phase 3: Toolbox modernization   (scope for every task: `datapack-editor/ tests/boot/mapcraft-tests/`)

**T3.1 Tool gating**: sonnet · GP · deps: T2.4
The editor tick runs tool logic (cursor, selection, fill, copy, paintbrush) only for players holding a Mapcraft tool: `if items entity @s weapon.mainhand *[custom_data~{mapcraft:{tool:…}}]` (use the tool items that exist; give them that `custom_data` where they are created). Nothing else changes behavior.
**Accept:** FUNC; `grep -c "weapon.mainhand" datapack-editor/data/mapcraft_editor/function/main.mcfunction` ≥ 1 (or the tick file T2.2 created).

**T3.2 Clicks via interaction**: sonnet · GP · deps: T3.1, V1.1
D4. While a player holds a tool, keep one `interaction` entity (tags `mapcraft.editor`, `mapcraft.click`; owner = player's `MC_PlayerID` score; `response:0b`) enclosing the player, moved with them each tick; remove it when the tool is put away. Advancements `mapcraft_editor:click/left` (`player_hurt_entity`) and `click/right` (`player_interacted_with_entity`) reward functions that revoke themselves and run the existing actions (position pick through the existing `targeted_block` raycast). Delete the HurtTime cursor detection and every magma cube summon.
**Accept:** FUNC; `! grep -rqE "HurtTime|magma_cube" datapack/data datapack-editor/data`. *User TODO:* left/right click with each tool in game.

**T3.3 Selection box as display entities**: sonnet · GP · deps: T3.2
D5. A selection shows 12 `block_display` bars (`block_state:"minecraft:white_concrete"` — a string id, `{Name:…}` is rejected on 26.3 —, `Glowing:1b` + `glow_color_override`, thickness 0.05, scaled to the edge length via a macro) and one `text_display` "dx × dy × dz" above it, all tagged `mapcraft.editor` + `mapcraft.sel.<MC_PlayerID>`, with `interpolation_duration`/`teleport_duration` 3 when resized. Copy's corner markers use the same helper. Functional case: set pos1/pos2 for a test player through the functions, assert 13 entities with that player's tag, then clear and assert 0.
**Accept:** FUNC (+2 cases); `! grep -rq magma_cube datapack-editor/data`.

**T3.4a Fill engine: macros, sliced `/fill`, job queue**: sonnet · GP · deps: T3.3
D18. Replace the per-block marker walk (`fill/x|y|z`, `fill/summon/*`, `fill/class/*`) with: the player's selection min/max (scores → storage `mapcraft_editor:job` keyed by `MC_PlayerID`) and macro `fill` commands. Modes: *filled* all → `fill … <block>`; air only → `fill … <block> keep`; blocks only → `fill … <block> replace #mapcraft:not_air`; *replaced* → `fill … <block> replace <filter block from slot 8>`; *deleted_entity* keeps its behavior with `kill @e[type=!player,…dx/dy/dz…]`. Block ids come from the existing `get_block` macro (slot 7/8). Slicing: whole Y layers per slice so that a slice is ≤ `max_block_modifications` blocks (read the game rule; if one layer is too big, split it along X); one slice per tick per player, driven by the editor tick from the queue; the existing progress bossbar shows slices done / total. Several players can run jobs at the same time. Async functional cases (before `TESTS:DONE`): a 41×6×201 fill (49 446 blocks) completes and `execute if blocks` matches a reference; replace stone→dirt; air-only keeps existing blocks.
**Accept:** FUNC (+3 cases); `! test -d datapack-editor/data/mapcraft_editor/function/built_in/fill/summon`.

**T3.4b Copy, cut, paste on structure templates**: sonnet · GP · deps: T3.4a, V1.1
D18. First create the void dimension `mapcraft_editor:buffer`: `dimension/buffer.json` with a flat generator (`biome:"minecraft:the_void"`, `layers:[]`, `features:false`, `lakes:false`) and a `dimension_type` **copied from the 26.3 generated `overworld.json`** (run the reports generator into `.cache/reports/` as in `project.md` *Gotchas*; never hand-write the 26.3 dimension_type format). Each player gets its own area in it (x = `MC_PlayerID` × 2048; clipboard at z = 0, undo at z = 1024). Copy: split the selection into 32×32×32 tiles; for each tile, `clone from <dim> … to mapcraft_editor:buffer …` into the player's clipboard area, then a structure block placed next to it in the buffer dimension saves it as `mapcraft_editor:clip/p<MC_PlayerID>/<i>_<j>_<k>` (`mode:"SAVE"`, `ignoreEntities:1b`, then a `redstone_block` on an adjacent block; remove both after). Store tile count and size in storage. Paste: for rotation 0/90/180/270 (from the existing angle choice) and an optional mirror, `place template` each tile at its rotated offset (compute offsets with scores; rotation pivots on the given position). Cut = copy, then a sliced air fill through the T3.4a queue. Delete the old `copy/execution/*` and `copy/angle/calc*` math that rotated positions block by block. Functional cases: copy a 40×3×5 shape whose origin holds `oak_stairs[facing=north]`, paste rotated `clockwise_90` → the stair is `facing=east` at the expected position and a block from the second tile is in place; check that one full 32³ tile places (if `place template` hits a block limit, record it in FACTS and shrink tiles to 16³).
**Accept:** FUNC (+2 cases); `! test -d datapack-editor/data/mapcraft_editor/function/built_in/copy/execution`. *User TODO:* copy/cut/paste with each rotation in game.

**T3.5 Per-player undo for building tools**: sonnet · GP · deps: T3.4b, V1.1
D14. Reuse the buffer dimension from T3.4b (the player's undo area). Before fill, paintbrush stroke region and paste: `clone from <dim> … to mapcraft_editor:buffer …` (sliced through the T3.4a queue, each clone ≤ the limit) into the player's undo area (forceload added and removed around the copy). `function mapcraft_editor:undo` (and a GUI button through `MC_Gui`) clones it back once with `clone from mapcraft_editor:buffer … to <dim> …`. Above the game rule `max_block_modifications` (default 32768, read it with `execute store result … run gamerule max_block_modifications`): no buffer, an actionbar warning. Functional case: fill a 4×4×4 area, undo, `execute if blocks` against an untouched copy.
**Accept:** FUNC (+1 case).

---

## Phase 4: In-world overlay

**T4.1 Generator output `editor`**: sonnet · TS · scope: `app/src/mapData.ts app/src/mapData.test.ts scripts/gen-sample.ts` · deps: T2.3
D8. The generator type becomes `{ datapack?, resourcepack?, editor? }`. Each generator owns `data/mapcraft_editor_data/function/overlay/<editor>/` in the editor tree. `saveMapData` validates `editor` paths like the others, wipes each owned folder, and writes `<map>/datapacks/mapcraft-editor-data/` with a `pack.mcmeta` (same formats as `mapcraft-data`). The **writer itself** (never a generator) writes `data/minecraft/tags/function/tick.json` listing every `mapcraft_editor_data:overlay/<editor>/tick` function present in the output. `gen-sample.ts` writes the same tree to `.cache/sample/editor-datapack/`. No generator emits `editor` yet; test the writer with a fake generator.
**Accept:** TEST; SAMPLE.

**T4.2 Overlay helpers in the editor pack**: sonnet · GP · scope: `datapack-editor/ tests/boot/mapcraft-tests/` · deps: T2.4, T3.5
D6. Load bumps `#generation mapcraft.overlay`. Macros: `overlay/spawn/bar {x,y,z,sx,sy,sz,qx,qy,qz,qw,color,tag}` (a `block_display` with a decomposed transformation) and `overlay/spawn/label {x,y,z,text,tag}` (`text_display`, `billboard:center`, `see_through:1b`). Every overlay entity gets tags `mapcraft.editor`, `mapcraft.overlay` and the given tag, plus the current generation score. Tick (every 10 ticks): kill overlay entities whose generation differs, or with no player tagged `mapcraft.editing` (creative/spectator, overlay on) within 32 blocks. `overlay/on` and `overlay/off` set or remove the player's `mapcraft.overlay.off` tag, and a GUI button calls them through `MC_Gui`. Facts: `block_state` is a string id; `teleport_duration` ≤ 59; a macro `$(…)` must never receive a whole compound. Async functional case (before `TESTS:DONE`): spawn a bar near a test marker, bump the generation, 20 ticks later assert it is gone.
**Accept:** FUNC (+1 case).

**T4.3 Trigger overlay**: sonnet · TS · scope: `app/src/core/gen/trigger.ts app/src/core/gen/trigger.test.ts app/src/core/gen/__snapshots__/trigger.test.ts.snap app/src/core/gen/geometry.ts app/src/core/gen/geometry.test.ts` · deps: T4.1, T4.2
`geometry.ts` (pure, tested): the 12 edges of a box → bar position/scale; a segment between two points → position, length scale, quaternion; yaw/pitch → quaternion. Trigger `generate` adds `editor` files under `data/mapcraft_editor_data/function/overlay/trigger/`: `tick.mcfunction` with one line per trigger, `execute positioned <center> if entity @a[tag=mapcraft.editing,tag=!mapcraft.overlay.off,distance=..24] unless entity @e[tag=mapcraft.ov.trigger.<id>,distance=..64] run function mapcraft_editor_data:overlay/trigger/<id>`, and `<id>.mcfunction` calling the T4.2 macros: 12 bars (light blue when repeatable, gold when only once) and a label `<name> · #<id> · <once|repeatable>` (English words, as in the trigger `en-US` lang).
**Accept:** TEST; SAMPLE; the snapshot contains `mapcraft.ov.trigger.`.

**T4.4 Cutscene overlay**: sonnet · TS · scope: `app/src/core/gen/cutscene.ts app/src/core/gen/cutscene.test.ts app/src/core/gen/__snapshots__/cutscene.test.ts.snap` · deps: T4.3
Same pattern under `overlay/cutscene/` (its own `tick.mcfunction`): for each cutscene within range of its first point, bars between successive points (orange), a short bar per point oriented by `rx`/`ry` (camera direction, from `geometry.ts`), and a label per point `<n> · <duration> s`.
**Accept:** TEST; SAMPLE; the snapshot contains `mapcraft.ov.cutscene.`.

---

## Phase 5: Game ↔ app loop

**T5.1 Reload sync**: sonnet · TS · scope: `datapack-editor/data/mapcraft_editor/function/load.mcfunction resource-pack/assets/mapcraft/lang/ app/src/shellWatch.ts app/src/core/shell.ts app/src/core/shell.test.ts app/src/store/global.ts` · deps: T4.2
Editor load runs `execute as @a run tellraw @s [{translate:"MC.command.editor",fallback:"/mapcraft editor %s",with:[{selector:"@s"}]},{text:" reloaded "},{score:{name:"#generation",objective:"mapcraft.overlay"}}]`: `load` runs without a player, so each player must receive the line **with their own name**, otherwise the app's player filter drops it (see *Log bridge lines* in the plan). Add `"MC.command.editor": "/mapcraft editor %s"` to every `resource-pack/assets/mapcraft/lang/*.json`. `shellWatch.ts` handles the core command `editor` (not a builtin) and sets `globalStore().lastReload = Date.now()`. Also add `lastSave` to the global store; T7.1 sets it.
**Accept:** TEST (a parser case for `reloaded`); FUNC.

**T5.2 Click a label to open in the app**: sonnet · TS · scope: `datapack-editor/ app/src/core/gen/trigger.ts app/src/core/gen/cutscene.ts app/src/core/gen/trigger.test.ts app/src/core/gen/cutscene.test.ts app/src/core/gen/__snapshots__/ app/src/builtin/trigger/shell.ts app/src/builtin/trigger/shell.test.ts app/src/builtin/cutscene/shell.ts app/src/builtin/trigger/main.vue app/src/builtin/cutscene/main.vue` · deps: T4.4, T5.1, T3.2, T7.2
Each overlay label gets an `interaction` (tags `mapcraft.editor`, `mapcraft.overlay`, kind + id in its tags). Left click (the T3.2 advancement, branching on the clicked entity's tags) runs, as the clicking player, `tellraw @s [{translate:"MC.command.<trigger|cutscene>",fallback:"/mapcraft <trigger|cutscene> %s",with:[{selector:"@s"}]},{text:" open <id>"}]` (the existing bridge format: the player's name is in the line, so the app's player filter keeps working). The shells route to the editor with `?id=<id>`, and both editors select that element when the query is present.
**Accept:** TEST; LINT; SAMPLE; FUNC. *User TODO:* click a trigger label in game → the app shows it.

**T5.3 Trigger dialog in game**: sonnet · GP · scope: `datapack-editor/ app/src/core/gen/trigger.ts app/src/core/gen/trigger.test.ts app/src/core/gen/__snapshots__/trigger.test.ts.snap app/src/builtin/trigger/shell.ts app/src/builtin/trigger/shell.test.ts` · deps: T5.2, V1.1
D10. Right click on a trigger label shows an inline `multi_action` dialog (`dialog show @s {type:"minecraft:multi_action",title:{text:…},actions:[{label:{text:…},action:{type:"run_command",command:"trigger MC_Gui set <code>"}}],exit_action:{label:{text:…}}}` — this exact shape loads on 26.3; build it with a macro, one field per `$(…)`): title = trigger name, buttons *Only once on/off*, *Re-capture corners* (starts the selection tool), *Teleport inside*. Buttons run `trigger MC_Gui set <code>` (code = 100000 + id × 10 + action) and the GUI dispatcher (running as that player) prints `/mapcraft trigger <player> set-once <id> <true|false>` with the same `tellraw @s` + `{selector:"@s"}` format, or starts the action. The trigger shell handles `set-once` through `loadMapData` → mutate → `saveMapData`.
**Accept:** TEST (a shell case for `set-once`); SAMPLE; FUNC. *User TODO:* toggle *only once* in game, `/reload`, the label color changes.

*(T5.4, the smooth cutscene camera, left the unattended run after Phase 1: its smoothness can only be judged in a client.
It is a User TODO spike, listed in `PLAN-v3.md` → Not in v3.)*

---

## Phase 6: Mapcraft UI kit
Source of truth for every visual decision: `docs/design/mapcraft-ui.html` (paste the relevant CSS and markup into the prompt).

**T6.0 Verify the kit stack**: haiku · RS · scope: none · deps: none
From reka-ui.com, npmjs.com and fontsource.org (exact names + source URL each):
a. The latest stable `reka-ui` version **published at least 14 days ago**, and its Vue peer range.
b. Exact component and part names for: Collapsible, Tabs, Select, Combobox (and its virtualization part), Switch, Checkbox, ToggleGroup, Slider, Splitter, Dialog, Tooltip, Toast, ContextMenu, DropdownMenu, Listbox, Tree.
c. Package names and CSS import paths for IBM Plex Sans (400/500/600) and JetBrains Mono (400/500) on Fontsource, and for a self-hosted **Material Symbols Outlined** variable font (e.g. the `material-symbols` package: how to import only the outlined set).
**Accept:** every item answered or "not found". The advisor writes the answers to *Verified facts*, then installs the packages itself (`pnpm --filter @mapcraft/app add …` with exact versions) and commits `chore(deps): add reka-ui and self-hosted fonts`.

**T6.1 Tokens, fonts, layout utilities**: sonnet · VUE · scope: `app/src/ui/tokens.css app/src/ui/base.css app/src/ui/layout.css app/src/main.ts` · deps: T6.0
`tokens.css`: every custom property of the page, with the same names and values: light on `:root`, dark under `@media (prefers-color-scheme: dark)`, plus the `.t-light` / `.t-dark` classes (used only by the gallery). `base.css`: the font imports from T6.0, body font and size (13 px), the focus ring, themed scrollbars, `prefers-reduced-motion`. `layout.css`: the few flex/spacing utilities the migration needs (`row column wrap items-center justify-between justify-end grow gap-1…6 p-1…6 px-* py-*` on the 4/8/12/16/24/32 scale); list the Quasar classes really used (`grep -rhoE 'class="[^"]*"' app/src --include=*.vue`) and map each one in a comment at the top. Import the three files in `main.ts` **after** Quasar's CSS.
**Accept:** BUILD; `diff <(grep -oE -- '--[a-z0-9-]+:' docs/design/mapcraft-ui.html | sort -u) <(grep -oE -- '--[a-z0-9-]+:' app/src/ui/tokens.css | sort -u)` prints nothing.

**T6.2 Form controls**: sonnet · VUE · scope: `app/src/ui/form/` · deps: T6.1
`McButton` (primary, secondary, ghost, danger, generate; sizes 32/24; icon-only needs `aria-label`; loading; disabled), `McIcon`, `McField` (label, help, error), `McInput` (text/number, mono, prefix, suffix, `v-model`), `McCoords` (x/y/z `v-model`), `McSelect` (Reka Select), `McItemPicker` (Reka Combobox, virtualized, over `gameList()` with `textureUrl()`, id shown in mono), `McSwitch`, `McCheckbox`, `McSegmented` (ToggleGroup), `McSlider`. Each reproduces the page's markup classes and states. Props: what the page needs plus the subset of Quasar props the code uses (`grep -rhoE '<q-(btn|input|select|toggle|slider)[^>]*' app/src`); list the supported props in the report. Pure logic (coordinate parsing, picker filtering) in `.ts` files with Vitest tests.
**Accept:** TEST; LINT.

**T6.3 Structure, overlays and gallery**: sonnet · VUE · scope: `app/src/ui/` except `app/src/ui/form/`, plus `app/src/pages/DevUi.vue app/src/router/routes.ts` · deps: T6.2
`McTabs`, `McSection` (collapsed summary), `McList`/`McRow` (28 px, kind icon, dirty dot), `McTree` (Reka Tree), `McTable`, `McMenu` (context + dropdown, shortcut slot, danger item), `McTooltip`, `McDialog`, `McToast` + `useToast()` (queue; info with an optional action such as *Undo*; errors stay until closed), `McCallout`, `McEmpty`, `McSplitter`. `app/src/ui/index.ts` exports the whole kit (form controls included). Dev-only route `/dev/ui` (registered only when `import.meta.env.DEV`) renders every component of the page in `.t-light` and `.t-dark` side by side. Vitest for the toast queue.
**Accept:** TEST; LINT; BUILD. *User TODO:* `pnpm dev:app` → `/dev/ui`, compare with `docs/design/mapcraft-ui.html`.

---

## Phase 7: App shell and navigation
Every task here builds with the kit (`@/app/ui`) and adds **no** new Quasar usage; files it rewrites end with no `<q-`.

**T7.1 Shell: rail, status bar, one Settings page**: sonnet · VUE · scope: `app/src/layouts/ app/src/components/menu/ app/src/components/bar/ app/src/components/status/ app/src/pages/Options.vue app/src/store/global.ts app/src/mapData.ts app/src/i18n/` · deps: T6.3, T5.1, T4.1
Replace the overlay drawer with a persistent left rail (icon + label per builtin from `builtinList`, Settings at the bottom). Title bar: `map › editor › element` plus the Ctrl K hint. New `components/status/StatusBar.vue` as on the page: bridge state (`logWatched`), player, Minecraft version, "saved N s ago" (`saveMapData` sets `globalStore().lastSave`), "N changes not in game yet" when `lastSave > lastReload`, and the gold *Generate the datapack* button. Settings live only in `pages/Options.vue` (move MapInfo and Lang there; remove them from the drawer and from the `layouts/Map.vue` dialog). D16: delete `DarkMode.vue`, its store field and every `$q.dark` call; the theme follows the OS.
**Accept:** LINT; BUILD; `! grep -rn "dark" app/src/store/global.ts`. *User TODO:* open a map → the rail stays visible; the status bar updates after a save and after `/reload`; switching the OS theme switches the app.

**T7.2 Notification diet**: haiku · GP · scope: `app/src/builtin/*/main.vue app/src/builtin/*/lang/` · deps: T6.3
In each editor, remove the notifications for the `start` and `end` (success) messages of save, autosave, generate and delete. Keep every failure, sent through `useToast().error(…)` instead of `$q.notify`. Delete the now-unused lang keys in both `en-US` and `fr-FR`. Give the worker the list from `grep -rn "\.start\|\.end'" app/src/builtin/*/main.vue`.
**Accept:** LINT; `! grep -rnE "(save|autosave|generate|delete)\.(start|end)" app/src/builtin/*/main.vue`.

**T7.3 Map home page**: sonnet · VUE · scope: `app/src/pages/Main.vue app/src/i18n/` · deps: T7.1
When a map is open, `/` shows the map icon and name (hero type), one card per editor with its element count (`loadMapData`) and kind icon, the status-bar state in full sentences, and a button per editor. No new data.
**Accept:** LINT; BUILD.

**T7.4 Command palette and shortcuts**: sonnet · VUE · scope: `app/src/palette.ts app/src/palette.test.ts app/src/components/palette/ app/src/layouts/Main.vue app/src/builtin/music/main.vue app/src/builtin/recipe/main.vue app/src/builtin/advancement/main.vue app/src/i18n/` · deps: T7.1, T7.2, T5.2
`palette.ts` (pure, tested): entries from builtins, `MapData` elements (triggers, cutscenes, music, recipes, advancements by name) and actions (create in an editor, undo, open settings); rank by prefix, then substring. `Palette.vue` as on the page: Ctrl K, ↑↓ ↵, Esc, shortcut shown per action. `G` then a letter goes to an editor (`G T` triggers, `G C` cutscenes, `G S` music, `G R` recipes, `G P` advancements, `G U` utility, `G ,` settings). `?` opens a cheat sheet. Music, recipe and advancement editors select the element from `?id=` / `?name=` like T5.2.
**Accept:** TEST; LINT; BUILD.

**T7.5 App undo/redo**: sonnet · TS · scope: `app/src/history.ts app/src/history.test.ts app/src/mapData.ts app/src/layouts/Main.vue app/src/builtin/*/main.vue app/src/i18n/` · deps: T7.4, T7.3
D13. `history.ts`: a bounded stack (50) of `MapData` snapshots pushed by `saveMapData` before writing, `undo()` / `redo()` restoring through `saveMapData` (without pushing again), and an event editors listen to in order to reload their data. Ctrl Z / Ctrl Shift Z in the layout, toast "Undone" / "Redone". The trigger delete loses its confirmation and shows the toast "<name> deleted · Undo". Music delete keeps its confirmation (sound files are not in the snapshot).
**Accept:** TEST (stack bound, undo/redo order, no push on restore); LINT; BUILD.

**T7.6 Recipe: station chosen at creation**: sonnet · VUE · scope: `app/src/builtin/recipe/` · deps: T7.5
Replace the 8 tabs: *New recipe* is the page's dialog (station cards: crafting 2×2 / 3×3, cooking, stonecutter, smithing). The list shows every recipe with its station icon; the editor shows only that station's view and options. The generated output is unchanged. The whole recipe editor is converted to the kit in this task.
**Accept:** LINT; BUILD; TEST; SAMPLE; `! grep -rn "<q-" app/src/builtin/recipe`.

**T7.7 Companion window**: sonnet · VUE · scope: `app/src/layouts/Companion.vue app/src/pages/Companion.vue app/src/router/routes.ts app/src/components/status/ app/src-tauri/capabilities/default.json app/src/i18n/` · deps: T7.1, T5.1, T6.3
A status-bar button switches the main window to 380 × 720, always on top, route `/companion`: bridge state, the reload gap with *Generate*, and the live list of the last captured cutscene points / trigger corners (from `onShellCommand`). A button goes back to the normal size and route. Add only the window permissions this needs.
**Accept:** LINT; CARGO; BUILD. *User TODO:* companion next to the game, add a cutscene point in game, it appears.

---

## Phase 8: Leave Quasar

**T8.1 Conversion rule + references**: sonnet · VUE · scope: `app/src/ui/MIGRATION.md app/src/ui/layout.css app/src/components/options/ app/src/components/editor/ app/src/components/Updater.vue app/src/pages/Map.vue app/src/pages/Error.vue` + 3 criteria files the worker names first (one with `q-select`, one with nested `q-expansion-item`, one with toggles and number inputs) · deps: T7.6, T7.7, T5.3
Write `MIGRATION.md`: each `q-*` tag and prop used in the code → its `Mc*` equivalent (from the page's mapping table), each Quasar utility class → `layout.css`, `$q.notify` → `useToast()`, `$q.loading` → the status bar, `$q.localStorage` → `localStorage`. Convert the listed files as references. End the file with the remaining files of `app/src/builtin/advancement/components/interface/` split into 4 batches of about 15.
**Accept:** LINT; BUILD; `! grep -n "<q-\|\$q\." <every converted file>`.

**T8.2a–d Criteria fan-out**: haiku · VUE · scope: the batch's file list from `MIGRATION.md` · deps: T8.1
4 parallel workers. Each gets `MIGRATION.md` and the 3 converted reference files pasted, numbered steps, and one before/after example per rule.
**Accept:** LINT; TEST; `! grep -ln "<q-\|\$q\." <batch files>`.

**T8.3a Editors: music, cutscene, trigger**: sonnet · VUE · scope: `app/src/builtin/music/ app/src/builtin/cutscene/ app/src/builtin/trigger/` · deps: T8.1
Convert with the rule. Keep behavior.
**Accept:** LINT; BUILD; `! grep -rn "<q-\|\$q\." app/src/builtin/{music,cutscene,trigger}`.

**T8.3b Editors: utility, advancement shell**: sonnet · VUE · scope: `app/src/builtin/utility/ app/src/builtin/advancement/main.vue app/src/builtin/advancement/components/` except `components/interface/` · deps: T8.1
Convert with the rule. Utility's block/item list reuses `McItemPicker`'s list rendering.
**Accept:** LINT; BUILD; `! grep -rn "<q-\|\$q\." app/src/builtin/utility app/src/builtin/advancement/main.vue`.

**T8.4 Remove Quasar**: sonnet · GP · scope: `app/package.json pnpm-lock.yaml app/vite.config.ts app/src/main.ts app/src/sass/ app/src/plugins/ app/src/` (leftovers only) · deps: T8.2a, T8.2b, T8.2c, T8.2d, T8.3a, T8.3b
Uninstall `quasar`, `@quasar/extras` and `@quasar/vite-plugin` (the advisor runs the `pnpm remove` itself). Remove the Quasar plugin setup, lang packs and the sass theme; drop `sass-embedded` only if no `.sass`/`.scss` file is left. Fix every leftover the grep finds.
**Accept:** `! grep -rnE "quasar|<q-|\$q\." app/src app/package.json app/vite.config.ts`; `pnpm install --frozen-lockfile`; TEST; BUILD; CARGO.

---

## Phase 9: Docs

**T9.1 TESTING.md v3 steps**: haiku · GP · scope: `TESTING.md` · deps: every Phase 5, 7 and 8 task
One numbered step per *User TODO* collected in the state file, in the existing `TESTING.md` style (what to do → what to expect).
**Accept:** the advisor reads the diff: every User TODO has a step.

