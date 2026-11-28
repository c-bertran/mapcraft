# Backlog v3 (plan: `PLAN-v3.md`)

Agents: **GP** = `general-purpose` · **VUE** = `voltagent-lang:vue-expert` · **TS** = `voltagent-lang:typescript-pro`
· **RS** = `voltagent-research:search-specialist` (read-only + web; its findings go to *Verified facts*)

Each task: model · agent · scope · deps · **accept** (the advisor runs it).
Paste into every worker prompt the relevant sections of `.claude/skills/mapcraft-dev/project.md` (Contracts, Datapack
conventions, Minecraft 26.3 facts, Gotchas) and the *Verified facts* of the state file.

Shorthands used in the accept lines (run from the repo root, `2>&1 | tail -40`):
- **FUNC** = `bash scripts/boot-test.sh datapack datapack-editor tests/boot/mapcraft-tests` → ends with `boot OK`, and
  `grep -c 'PASS:' .cache/run/server.log` ≥ the baseline from V1.2 (+ the cases the task adds). Before T2.2 the command is
  `bash scripts/boot-test.sh datapack tests/boot/mapcraft-tests`.
- **RUNTIME** = `bash scripts/boot-test.sh datapack tests/boot/runtime-tests` → `boot OK` and only `PASS:` lines.
- **SAMPLE** = `node scripts/gen-sample.ts && bash scripts/boot-test.sh datapack datapack-editor .cache/sample/datapack .cache/sample/editor-datapack`
  (before T4.1: `… datapack .cache/sample/datapack`).
- **TEST** = `pnpm test` · **LINT** = `pnpm lint` · **BUILD** = `pnpm --filter @mapcraft/app build` (one at a time) · **CARGO** = `cargo check --manifest-path app/src-tauri/Cargo.toml`.
- Parallel boot tests need distinct `BOOT_RUN=<task id>` (log in `.cache/run/<task id>/server.log`).

Every UI or in-game behavior that no check can prove goes to *User TODOs* with the `TESTING.md` step that T7.1 writes.
Every user-facing string goes in both `en-US` and `fr-FR`.
Where `project.md` still describes Quasar (*UI conventions*, `$q` usage, "keep the Quasar style"), `PLAN-v3.md` D15–D17 win.
From Phase 6 on, no task adds a new Quasar usage.

---

## Phase 1: Verify

**V1.1 Verify 26.3 facts**: haiku · RS · scope: none · deps: none
For Minecraft Java 26.3, from minecraft.wiki / misode.github.io (exact field names + source URL each):
a. Display entities: `transformation` (decomposed fields), `interpolation_duration`, `start_interpolation`, `teleport_duration` (max value), `billboard`, `see_through`, `background`, `text_opacity`, `line_width`, `view_range`, `brightness`, `glow_color_override` (+ `Glowing`); `text_display` `text` as SNBT component.
b. `interaction` entity: `width`, `height`, `response`, `attack`/`interaction` fields; `execute on attacker` / `on target`; do the advancement triggers `player_hurt_entity` and `player_interacted_with_entity` fire when a **creative** player clicks it?
c. `/dialog`: `dialog show <targets> <dialog>` with an inline SNBT dialog; types (`notice`, `confirmation`, `multi_action`, `dialog_list`); action types and whether `run_command` asks for confirmation; inputs (`boolean`, `text`) and `dynamic/run_command` templates; may a function (permission level 2) run it?
d. Can `/spectate` target a display entity (or `marker`/`item_display`)? Does the view follow `teleport_duration` interpolation?
e. `/particle` viewers syntax (`force|normal <viewers>`).
f. Datapack custom dimension: minimal `dimension` + `dimension_type` JSON for a void dimension; `execute in` it; cross-dimension `/clone` syntax.
g. `/clone` and `/fill` block-count limit on 26.3 and the game rule that changes it.
**Accept:** every item answered or marked "not found". The advisor writes the answers to *Verified facts*.

**V1.2 Baseline (advisor, no worker)**: deps: none
Run `bash scripts/boot-test.sh datapack tests/boot/mapcraft-tests`, the sample boot and `pnpm test`. Record the `PASS:` count, the test count and any red line under *Verified facts*. If something is already red, record it; it is not this plan's job unless a task touches it.

---

## Phase 2: Datapack split

**T2.1 Classify runtime vs editor**: sonnet · GP · scope: `docs/design/datapack-split.md` · deps: V1.2
Table of every folder and loose file under `datapack/data/mapcraft/function/` (and `advancement/`, `predicate/`, tags, `install/`): **runtime** (needed by a published map: trigger, music, cutscene playback, player position/id, math…), **editor** (cursor, selection, fill, copy, paintbrush, gui, tools…) or **both**. Evidence column: who calls it (`grep -rn "function mapcraft:<path>"` in `datapack/`, in `app/src/core/gen/*.ts` and in `tests/`). Scoreboards and storages: which side creates them. End with the move list and the calls that cross the boundary.
**Accept:** the file lists every entry of `ls datapack/data/mapcraft/function/built_in` and `ls datapack/data/mapcraft/function`; no row without evidence.

**T2.2 Split the datapack**: sonnet · GP · scope: `datapack/ datapack-editor/ tests/boot/mapcraft-tests/` · deps: T2.1
Create `datapack-editor/` (same `pack.mcmeta` format as `datapack/`, description "Mapcraft editor", namespace `mapcraft_editor`, its own `load`/`tick` function tags with `"replace": false`, `spyglass.json`). Move every **editor** entry from T2.1, rename its calls to `mapcraft_editor:`. The runtime may never call `mapcraft_editor:`; an editor function may call `mapcraft:`. Shared scoreboards are created by the runtime load. The editor tick keeps the per-player model (`MC_PlayerID`). Update `tests/boot/mapcraft-tests` to the new paths without weakening any case.
**Accept:** `bash scripts/boot-test.sh datapack` → `boot OK`; FUNC (PASS count = baseline); `! grep -rqE "mapcraft_editor:" datapack/data`.

**T2.3 Embed, install, export, CI**: sonnet · TS · scope: `scripts/build-packs.ts app/src/core/packs.ts app/src/core/packs.test.ts app/src/core/export.ts app/src/core/export.test.ts app/src/world.ts app/src-tauri/tauri.conf.json .github/workflows/boot.yml .gitignore` · deps: T2.2
`build-packs.ts` also zips `datapack-editor/` → `app/src-tauri/resources/datapack-editor.zip` (add it to `bundle.resources`). `installPacks` installs it into `<map>/datapacks/mapcraft-editor/` with the jar's formats, and the reset path of `installWorld` wipes it like the runtime pack. `selectFiles` excludes every path under `datapacks/mapcraft-editor/` and `datapacks/mapcraft-editor-data/` (D9). `boot.yml` boots `datapack datapack-editor`. Tests for install paths and the export filter.
**Accept:** TEST; `node scripts/build-packs.ts && ls app/src-tauri/resources/datapack-editor.zip`; CARGO.

**T2.4 Runtime cleanup guard**: sonnet · GP · scope: `datapack/ datapack-editor/ tests/boot/runtime-tests/ tests/boot/mapcraft-tests/` · deps: T2.2
D7: the editor tick stores the game time in `#editor_tick mapcraft.state` each tick. A runtime function scheduled every 40 ticks kills `@e[tag=mapcraft.editor]` when the game time minus `#editor_tick` is over 40 (or the score is unset). Every entity the editor pack summons gets tag `mapcraft.editor` (update the existing summons). New harness `tests/boot/runtime-tests/` (same `PASS:`/`FAIL:` style as `mapcraft-tests`, chunks (0,0)/(1,0)): summon a tagged `block_display`, wait > 40 ticks via `schedule`, check it is gone. Add a case to `mapcraft-tests`: with the editor pack loaded, the tagged entity survives.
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
D5. A selection shows 12 `block_display` bars (white concrete, glowing, thickness 0.05, scaled to the edge length via a macro) and one `text_display` "dx × dy × dz" above it, all tagged `mapcraft.editor` + `mapcraft.sel.<MC_PlayerID>`, with `interpolation_duration`/`teleport_duration` 3 when resized. Copy's corner markers use the same helper. Functional case: set pos1/pos2 for a test player through the functions, assert 13 entities with that player's tag, then clear and assert 0.
**Accept:** FUNC (+2 cases); `! grep -rq magma_cube datapack-editor/data`.

**T3.4 Per-player undo for building tools**: sonnet · GP · deps: T3.3, V1.1
D14. Void dimension `mapcraft_editor:buffer` (from V1.1 f). Before fill, paintbrush stroke region and paste: clone the affected region into the player's slot (x = `MC_PlayerID` × 1024, forceload added and removed around the copy). `function mapcraft_editor:undo` (and a GUI button through `MC_Gui`) clones it back once. Above the verified limit (V1.1 g): no buffer, an actionbar warning. Functional case: fill a 4×4×4 area, undo, `execute if blocks` against an untouched copy.
**Accept:** FUNC (+1 case).

---

## Phase 4: In-world overlay

**T4.1 Generator output `editor`**: sonnet · TS · scope: `app/src/mapData.ts app/src/mapData.test.ts scripts/gen-sample.ts` · deps: T2.3
D8. The generator type becomes `{ datapack?, resourcepack?, editor? }`. Each generator owns `data/mapcraft_editor_data/function/overlay/<editor>/` in the editor tree. `saveMapData` validates `editor` paths like the others, wipes each owned folder, and writes `<map>/datapacks/mapcraft-editor-data/` with a `pack.mcmeta` (same formats as `mapcraft-data`). The **writer itself** (never a generator) writes `data/minecraft/tags/function/tick.json` listing every `mapcraft_editor_data:overlay/<editor>/tick` function present in the output. `gen-sample.ts` writes the same tree to `.cache/sample/editor-datapack/`. No generator emits `editor` yet; test the writer with a fake generator.
**Accept:** TEST; SAMPLE.

**T4.2 Overlay helpers in the editor pack**: sonnet · GP · scope: `datapack-editor/ tests/boot/mapcraft-tests/` · deps: T2.4, T3.3
D6. Load bumps `#generation mapcraft.overlay`. Macros: `overlay/spawn/bar {x,y,z,sx,sy,sz,qx,qy,qz,qw,color,tag}` (a `block_display` with a decomposed transformation) and `overlay/spawn/label {x,y,z,text,tag}` (`text_display`, `billboard:center`, `see_through:1b`). Every overlay entity gets tags `mapcraft.editor`, `mapcraft.overlay` and the given tag, plus the current generation score. Tick (every 10 ticks): kill overlay entities whose generation differs, or with no player tagged `mapcraft.editing` (creative/spectator, overlay on) within 32 blocks. `overlay/on` and `overlay/off` set or remove the player's `mapcraft.overlay.off` tag, and a GUI button calls them through `MC_Gui`. Functional case: spawn a bar near a test marker, bump the generation, assert it is gone.
**Accept:** FUNC (+1 case).

**T4.3 Trigger overlay**: sonnet · TS · scope: `app/src/core/gen/trigger.ts app/src/core/gen/trigger.test.ts app/src/core/gen/__snapshots__/trigger.test.ts.snap app/src/core/gen/geometry.ts app/src/core/gen/geometry.test.ts` · deps: T4.1, T4.2
`geometry.ts` (pure, tested): the 12 edges of a box → bar position/scale; a segment between two points → position, length scale, quaternion; yaw/pitch → quaternion. Trigger `generate` adds `editor` files under `data/mapcraft_editor_data/function/overlay/trigger/`: `tick.mcfunction` with one line per trigger, `execute positioned <center> if entity @a[tag=mapcraft.editing,tag=!mapcraft.overlay.off,distance=..24] unless entity @e[tag=mapcraft.ov.trigger.<id>,distance=..64] run function mapcraft_editor_data:overlay/trigger/<id>`, and `<id>.mcfunction` calling the T4.2 macros: 12 bars (light blue when repeatable, gold when only once) and a label `<name> · #<id> · <once|repeatable>` (English words, as in the trigger `en-US` lang).
**Accept:** TEST; SAMPLE; the snapshot contains `mapcraft.ov.trigger.`.

**T4.4 Cutscene overlay**: sonnet · TS · scope: `app/src/core/gen/cutscene.ts app/src/core/gen/cutscene.test.ts app/src/core/gen/__snapshots__/cutscene.test.ts.snap` · deps: T4.3
Same pattern under `overlay/cutscene/` (its own `tick.mcfunction`): for each cutscene within range of its first point, bars between successive points (orange), a short bar per point oriented by `rx`/`ry` (camera direction, from `geometry.ts`), and a label per point `<n> · <duration> s`.
**Accept:** TEST; SAMPLE; the snapshot contains `mapcraft.ov.cutscene.`.

---

## Phase 5: Game ↔ app loop

**T5.1 Reload sync**: sonnet · TS · scope: `datapack-editor/data/mapcraft_editor/function/load.mcfunction app/src/shellWatch.ts app/src/core/shell.ts app/src/core/shell.test.ts app/src/store/global.ts` · deps: T4.2
Editor load prints, to every player, the bridge line `/mapcraft editor <player> reloaded <generation>` (same `tellraw` + translate-fallback format as the existing commands). `shellWatch.ts` handles the core command `editor` (not a builtin) and sets `globalStore().lastReload = Date.now()`. Also add `lastSave` to the global store; T7.1 sets it.
**Accept:** TEST (a parser case for `reloaded`); FUNC.

**T5.2 Click a label to open in the app**: sonnet · TS · scope: `datapack-editor/ app/src/core/gen/trigger.ts app/src/core/gen/cutscene.ts app/src/core/gen/trigger.test.ts app/src/core/gen/cutscene.test.ts app/src/core/gen/__snapshots__/ app/src/builtin/trigger/shell.ts app/src/builtin/trigger/shell.test.ts app/src/builtin/cutscene/shell.ts app/src/builtin/trigger/main.vue app/src/builtin/cutscene/main.vue` · deps: T4.4, T5.1, T3.2, T7.2
Each overlay label gets an `interaction` (tags `mapcraft.editor`, `mapcraft.overlay`, kind + id in its tags). Left click (the T3.2 advancement, branching on the clicked entity's tags) prints `/mapcraft <trigger|cutscene> <player> open <id>`. The shells route to the editor with `?id=<id>`, and both editors select that element when the query is present.
**Accept:** TEST; LINT; SAMPLE; FUNC. *User TODO:* click a trigger label in game → the app shows it.

**T5.3 Trigger dialog in game**: sonnet · GP · scope: `datapack-editor/ app/src/core/gen/trigger.ts app/src/core/gen/trigger.test.ts app/src/core/gen/__snapshots__/trigger.test.ts.snap app/src/builtin/trigger/shell.ts app/src/builtin/trigger/shell.test.ts` · deps: T5.2, V1.1
D10. Right click on a trigger label shows a `/dialog` (syntax from V1.1 c): title = trigger name, buttons *Only once on/off*, *Re-capture corners* (starts the selection tool), *Teleport inside*. Buttons run `trigger MC_Gui set <code>` (code = 100000 + id × 10 + action) and the GUI dispatcher prints `/mapcraft trigger <player> set-once <id> <true|false>` or starts the action. The trigger shell handles `set-once` through `loadMapData` → mutate → `saveMapData`.
**Accept:** TEST (a shell case for `set-once`); SAMPLE; FUNC. *User TODO:* toggle *only once* in game, `/reload`, the label color changes.

**T5.4 Smooth cutscene camera (conditional)**: sonnet · GP · scope: `datapack/data/mapcraft/function/built_in/cutscene/ app/src/core/gen/cutscene.ts app/src/core/gen/cutscene.test.ts app/src/core/gen/__snapshots__/cutscene.test.ts.snap tests/boot/mapcraft-tests/` · deps: T5.2, V1.1
Only if V1.1 d says a player can spectate a display entity and follows its interpolation: the camera becomes a display entity teleported once per point with `teleport_duration` = the segment's ticks (split segments longer than the verified max). Otherwise the advisor marks this task `skipped` with the V1.1 answer as the reason.
**Accept:** TEST; SAMPLE; FUNC. *User TODO:* play a cutscene, the camera is smooth.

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

**T8.1 Conversion rule + references**: sonnet · VUE · scope: `app/src/ui/MIGRATION.md app/src/ui/layout.css app/src/components/options/ app/src/components/editor/ app/src/components/Updater.vue app/src/pages/Map.vue app/src/pages/Error.vue` + 3 criteria files the worker names first (one with `q-select`, one with nested `q-expansion-item`, one with toggles and number inputs) · deps: T7.6, T7.7, T5.3, T5.4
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

