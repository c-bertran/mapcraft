# Mapcraft v3: in-world editor + front redesign

Target: **Minecraft Java 26.3**, the same Tauri 2 app. v3 makes the game itself part of the editor (map data drawn
live in the world, clicks and forms in game), modernizes the building tools, and gives the app one coherent shell.
Rule for the whole plan: every phase ends with a check that proves it works. **No `mapcraft.yaml` schema change.**

Sources: `docs/design/directions.html` (tab *Cinq propositions*: research, audit, P2/P3/P4 mockups),
`docs/design/mapcraft-ui.html` (the design system: tokens, components, composition, Quasar mapping) and the design
discussion of 2026-11-28. Estimated effort: **~42 working days** for one developer.

## Reference material: `test_datapack/` (inspiration only, never copy)

`test_datapack/` holds **Axis** (a modern world-editor datapack + resource pack, `Axis Datapack/` and
`Axis Resourcepack/`), kept locally and gitignored. Read it to understand how a current (1.21.11 → 26.x) datapack solves a
problem before designing Mapcraft's own solution. Useful places:

| Topic | Where in `test_datapack/Axis Datapack/data/xwe/` | Used by |
|---|---|---|
| Left/right clicks with an `interaction` entity + advancements | `function/core/main.mcfunction`, `advancement/interaction_check_*.json`, `function/core/uni/click/` | T3.2 |
| Selection box as one interpolated display entity | `function/sel/regionbox/` | T3.3, T4.2 |
| Labels spawned only near the editor (24/28-block hysteresis) | `function/markertag/` | T4.2 |
| `/dialog` menus, buttons through one `trigger` objective | `function/dialog/`, `advancement/unitrigger.json` | T5.3 |
| Undo through a custom buffer dimension + forceload | `function/history/`, `dimension/`, `dimension_type/` | T3.4 |
| Tool items with `custom_data`, tick work only while held | `function/core/tick_creative.mcfunction` | T3.1 |
| Version check that pauses the pack, uninstall | `function/core/load/start.mcfunction`, `function/uninstall/` | (not in v3; read only) |

**Hard rule.** Axis is under the PolyForm Shield 1.0.0 license, which forbids using its code in a competing product.
Understand the technique, then write Mapcraft's own implementation from the Minecraft docs and our conventions.
**Never copy, paste or lightly rename Axis code, file layouts, function names, storage names, texts or assets.** Never
copy anything from `test_datapack/` into the repo. Mapcraft keeps its own model where it is better: per-player state
(`MC_PlayerID`), not Axis's single global operator token.

---

## Decisions (defaults chosen; change them here before starting)

| # | Decision | Default | Why |
|---|---|---|---|
| D1 | Datapack layout | **Split in two embedded packs**: `datapack/` (runtime, namespace `mapcraft`, ships with published maps) and `datapack-editor/` (namespace `mapcraft_editor`: tools, overlay, dialogs, log emitters). Installed as `datapacks/mapcraft/` and `datapacks/mapcraft-editor/`. | Today one tick runs the map logic *and* the editor tools for every player; a published map ships and runs the whole editor. |
| D2 | Toolbox scope | **Keep every building tool** (selection, fill, copy, paintbrush) and modernize it. | Mapcraft is a complete toolbox (user decision). |
| D3 | Multiplayer | **Per-player state everywhere** (`MC_PlayerID`, per-player scores and tags), several editors at once. | Already the v2 model, and better than a single global operator token. |
| D4 | Clicks | **`interaction` entity + advancements** (`player_hurt_entity` = left, `player_interacted_with_entity` = right). No `HurtTime` polling, no magma cubes. | Event-driven, both buttons, no fake mobs with 2147483647 HP. |
| D5 | In-world visuals | **Display entities only** (`block_display` bars, `text_display` labels, `item_display`). No resource-pack dependency: everything must render without the Mapcraft resource pack. | Static display entities cost nothing per tick; the log bridge already works without the resource pack. |
| D6 | Overlay lifetime | Overlay entities spawn **only near an editing player** (show ≤ 24 blocks, remove > 32) and carry a **generation** score bumped at each editor load; stale generations are killed. | Keeps the world clean, avoids ghosts after `/reload`. |
| D7 | Published-map safety | Every entity the editor pack spawns has tag `mapcraft.editor`. The **runtime** pack kills `@e[tag=mapcraft.editor]` (every 40 ticks) when the editor pack has not ticked for 40 ticks. | Display entities are saved in chunks: without this, an exported map would show editor boxes forever. |
| D8 | Generated overlay data | Generators may return a third output `editor`, written to `<map>/datapacks/mapcraft-editor-data/` (namespace `mapcraft_editor_data`). Geometry (bar scales, quaternions, camera orientation) is **computed in TypeScript**, not in mcfunction. | Pure, snapshot-tested math instead of scoreboard trigonometry. |
| D9 | Export | Exclude `datapacks/mapcraft-editor/` and `datapacks/mapcraft-editor-data/` from `map.zip`. | Published maps carry the runtime only (D1, D7). |
| D10 | In-game forms | **`/dialog`** for editing a trigger in game. Buttons go through `trigger MC_Gui` (existing convention), never an op `run_command`. Removes "`/dialog` menus" from the out-of-scope list. | Edit without alt-tab; `trigger` needs no permission. |
| D11 | Game ↔ app | Game → app stays the `latest.log` bridge, with new commands (`reloaded`, `open`, `set-once`). App → game stays *generate + `/reload` by the player*; the app shows the gap instead of pretending it is synced. | The app cannot reload the game; honest state beats fake sync. |
| D12 | App shell | **P2 + P3 + P4** from the design page: persistent left rail, bottom status bar, one Settings page, Ctrl K palette with `G <letter>` shortcuts, app-level undo, companion window, built with the D15 kit. | The research and audit in `docs/design/directions.html`. |
| D13 | Undo scope | App undo = a bounded stack (50) of `MapData` snapshots restored through `saveMapData`. Covers everything in `mapcraft.yaml`. **Not** sound files on disk: music deletion keeps its confirmation. | One mechanism for all editors; no data loss on files the snapshot can't restore. |
| D15 | UI stack | Keep **Vue 3 + Pinia + vue-router + vue-i18n**. **Remove Quasar** (and `@quasar/extras`, `@quasar/vite-plugin`, the sass theme). New kit `app/src/ui/` (`Mc*` components) on **Reka UI** (headless: behavior, keyboard, a11y) styled only with the CSS variables of `docs/design/mapcraft-ui.html`. No Tailwind. | Quasar's Material defaults fight the identity the redesign needs (see the `!important` patches in `css.sass`). Astro and React add nothing to a Tauri SPA. |
| D16 | Look and feel | Exactly `docs/design/mapcraft-ui.html`: theme **follows the OS** (`prefers-color-scheme`; the dark-mode setting is removed), sober chrome (Minecraft styling only inside a builtin's canvas), engine density (rows 28 px, controls 32 px, UI text 13 px, inputs 14 px), IBM Plex Sans + JetBrains Mono, Material Symbols Outlined. Fonts and icons are **self-hosted** packages (no network at runtime). | Agreed with the user on 2026-11-28 ("a calm engine": Godot density, Notion calm). |
| D17 | Migration | The kit mirrors the subset of Quasar props the code really uses; conversion follows one written rule (`app/src/ui/MIGRATION.md`) and 3 reference files, then batches (the 63 advancement criteria files go to haiku in parallel, as in v2). Quasar is uninstalled only when `grep` finds no use left. | Mechanical, verifiable, and the same fan-out that worked for these files in v2. |
| D18 | Building-tool engine | **No more per-block marker walk.** Coordinates go through **function macros** (`$fill $(x1) $(y1) $(z1) $(x2) $(y2) $(z2) …`, values copied from scores into storage). Fill, replace, air-only, block-only = native `/fill` (`replace <filter>`, `keep`, `replace #mapcraft:not_air`), **sliced** to ≤ `max_block_modifications` blocks and spread over ticks through a per-player job queue, with the existing progress bossbar. Copy = the region is cloned in 32×32×32 tiles (= 32768 blocks, the clone limit) into the buffer dimension, then each tile is saved as a structure template by a structure block placed there. Paste = `place template <tile> <pos> <rotation> <mirror>` per tile at rotated offsets, so block states rotate too (stairs, doors, rails). Cut = copy, then a sliced air fill. | v1 summoned one marker per block and walked them recursively: O(volume) entities and selectors, capped by the command chain limit. Macros remove the "fixed coordinates" limit that forced that design, and templates bring the rotation `/clone` lacks. |
| D14 | Building-tool undo | **One level per player**, through a void buffer dimension `mapcraft_editor:buffer` (one slot per `MC_PlayerID`). Above the verified clone limit: no undo, with a warning. | Per-player undo is something a global-state editor cannot do. |

---

## Phase 1: Verify — **done on 2026-11-28** (planning session)

Answered from the 26.3 server jar itself (`--server --reports`: `commands.json`, `registries.json`, generated
`data/`), a throwaway probe datapack booted on a real 26.3 server (`.cache/probe/`), and minecraft.wiki. Results are in
*Verified facts (Phase 1)* at the end of this plan. Baseline on `v3` @ 698592f: functional boot **24 `PASS:`**, 0 `FAIL:`;
sample boot green (trigger, music, cutscene, recipe, advancement; utility skipped); `pnpm test` **69 tests in 22 files**.

One gap found: `scripts/boot-test.sh` stops the server as soon as `Done (` appears, so no tick runs after load and a
test that needs `schedule` (T2.4, T4.2) cannot pass. Task T1.3 adds a wait option before Phase 2.

---

## Phase 2: Datapack split (≈4 days)

Classify every function folder of `datapack/` as runtime or editor (with call-graph evidence, including the calls that
the generators in `app/src/core/gen/*.ts` emit). Move the editor part to `datapack-editor/` (D1). Embed and install the
third pack, exclude the editor packs from export (D9), and add the runtime cleanup guard (D7) with its own test run.

**Done when:** `datapack` alone boots; `datapack` + `datapack-editor` + functional tests boot with at least the baseline
`PASS:` count; the runtime-only test run proves editor entities are killed; `node scripts/build-packs.ts` writes 3 zips.

---

## Phase 3: Toolbox modernization (≈6 days)

Editor tick work runs only for players holding a Mapcraft tool. Clicks move to `interaction` + advancements (D4).
The selection box becomes 12 `block_display` bars plus a size label, interpolated (D5). Fill, replace, copy, cut and
paste are rebuilt on macros, sliced native `/fill` and structure templates with rotation (D18). Fill, paintbrush and
paste get a one-level per-player undo (D14).

**Done when:** no `HurtTime`, no `magma_cube` and no per-block marker walk (`fill/summon`, `copy/execution`) left in either
pack; functional tests cover the selection box, a fill above 32768 blocks, replace, a rotated paste across tile borders
(block states rotated) and undo (fill → undo → `execute if blocks` equals the original); boot green.

---

## Phase 4: In-world overlay (≈6 days)

New generator output `editor` (D8). The editor pack provides generic overlay helpers: generation, proximity despawn,
per-player on/off, spawn macros for bars and labels (D6). Triggers draw their 12 edges plus a label
(`name · #id · once/repeatable`, color by mode). Cutscenes draw the path between points, a camera-orientation marker on
each point, and number + duration labels.

**Done when:** sample boot with the editor-data pack is green; generator snapshots contain the overlay; a functional test
spawns a trigger overlay near a test player and checks the entity count; manual check in `TESTING.md`.

---

## Phase 5: Game ↔ app loop (≈5 days)

- Editor load prints `reloaded` to the log; the app knows when the game caught up.
- Clicking an overlay label opens that element in the app (`open`).
- Right-clicking a trigger label opens a `/dialog` to toggle *only once*, re-capture the corners, or teleport (`set-once` goes back to the app).
- The smooth display-entity cutscene camera is **out of the unattended run**: Phase 1 confirmed `/spectate` accepts any entity, but whether the view follows `teleport_duration` interpolation can only be seen in a client. It becomes a manual spike for the user (see *Not in v3*).

**Done when:** parser tests cover the new commands; functional boot green; manual checks in `TESTING.md`.

---

## Phase 6: Mapcraft UI kit (≈5 days)

Verify the Reka UI facts (version, component names, virtualized Combobox). Install Reka UI, the self-hosted fonts and
icons. `app/src/ui/tokens.css` reproduces the page's tokens exactly; the `Mc*` components reproduce its markup and states.
A dev-only gallery route (`/dev/ui`) renders every component in both themes, so the user can compare it with the page.

**Done when:** `pnpm test` and the app build pass; the gallery shows every component of the page; tokens match the page
(advisor diff of the variable lists).

---

## Phase 7: App shell and navigation (≈8 days)

Built with the kit. Persistent rail; one Settings page (no more theme/lang in three places); status bar (bridge, player,
version, saved N s ago, "N changes since `/reload`"); no more start/success toasts, failures only; map home page
(counts per editor, status, shortcuts); Ctrl K palette over editors, elements and actions with `G <letter>` and `?`;
app-level undo/redo (D13) replacing the trigger delete confirmation; recipe editor with the station chosen at creation
instead of 8 tabs; companion window (narrow, always on top, live points and reload gap).

**Done when:** `pnpm test`, `pnpm --filter @mapcraft/app build` and `cargo check` pass; every UI behavior has a manual
step in `TESTING.md`.

---

## Phase 8: Leave Quasar (≈6 days)

Write the conversion rule and convert 3 reference criteria files; fan out the remaining criteria files to haiku batches;
convert the other editors and components; then uninstall Quasar and delete its theme, plugin setup and `$q` leftovers.

**Done when:** `! grep -rnE "quasar|<q-|\$q\." app/src app/package.json app/vite.config.*` and the full app checks pass.

---

## Phase 9: Docs (≈0.5 day)

Add the v3 manual steps to `TESTING.md`. List the durable facts for `.claude/skills/mapcraft-dev/project.md` in the
build report (the advisor must not write `.claude/`).

---

## Finish checks

```
pnpm test
pnpm --filter @mapcraft/app build
cargo check --manifest-path app/src-tauri/Cargo.toml
bash scripts/boot-test.sh datapack
bash scripts/boot-test.sh datapack datapack-editor tests/boot/mapcraft-tests      # PASS count ≥ baseline
bash scripts/boot-test.sh datapack tests/boot/runtime-tests                       # cleanup guard
node scripts/gen-sample.ts && bash scripts/boot-test.sh datapack datapack-editor .cache/sample/datapack .cache/sample/editor-datapack
node scripts/build-packs.ts                                                       # 3 zips
! grep -rnE "quasar|<q-|\$q\." app/src app/package.json                           # Quasar fully gone
```

## Not in v3 (on purpose)

Smooth cutscene camera (manual spike first: spectate a `block_display` moved with `teleport_duration` ≤ 59 and look) ·
P1 (graph of links between elements) · P5 (sentence editor) · progressive disclosure in the 55 advancement criteria
panels · data-driven GameTest migration (the current harness works) · multi-version pack overlays (latest version only,
as in v2) · music attenuation overlay (music has no position data) · any `mapcraft.yaml` schema change.

## Verified facts (Phase 1, Minecraft Java 26.3)

Source tags: **[jar]** = 26.3 server reports, **[probe]** = probe datapack on a real 26.3 server, **[wiki]** = minecraft.wiki, **[axis]** = observed in `test_datapack/` (read only).

**Display entities**
- `block_display` `block_state` is a **string id** (`block_state:"minecraft:white_concrete"`) or an object keyed by **`id`**. The old `{Name:"…"}` form is **rejected** with a serialization error. [probe]
- `teleport_duration` is **clamped to 59** ticks (1000 → 59). Split longer moves. [probe]
- Accepted and read back: `billboard:"center"`, `glow_color_override` (int RGB) with `Glowing:1b`, `line_width`, `see_through`, `background`, `brightness:{sky,block}`, `view_range`, `shadow`, `interpolation_duration`, and a decomposed `transformation:{translation, left_rotation, scale, right_rotation}`. `start_interpolation` < 0 means "now". [probe][wiki]
- `text_display` `text` is an SNBT text component (`text:{text:"…"}`). [probe]
- Entities summoned from a `load` function in a forceloaded chunk exist immediately (`@e` finds them in the same function). [probe]
- A macro line fails silently when a `$(…)` value is a whole compound: read single fields with `data get … <path>` into storage. [probe]

**Interaction entity and clicks**
- Fields: `width`, `height`, `response` (byte), `attack{player, timestamp}`, `interaction{player, timestamp}`. `execute on attacker` = last left-clicker, `execute on target` = last right-clicker. [wiki][probe]
- Left click fires `player_hurt_entity`, right click fires `player_interacted_with_entity`. [wiki]
- Creative mode: not testable headless. A shipped datapack relies on it for creative players (click entity created only for creative players, around them, `response:0b`). Manual check stays in `TESTING.md`. [axis]

**Dialogs**
- `dialog show <targets> <dialog>` / `dialog clear <targets>`, permission level 2 (`gamemasters`): functions may run it (default `function-permission-level` = 2). Targets must be players. [jar]
- Inline SNBT dialogs load: `multi_action` with `actions:[{label, action:{type:"run_command", command:"trigger MC_Gui set N"}}]` and `exit_action`; `notice` with `inputs:[{type:"minecraft:boolean", key, label}]` and `action:{type:"dynamic/run_command", template:"trigger MC_Gui set $(key)"}`. [probe]
- Types: `notice`, `confirmation`, `multi_action`, `server_links`, `dialog_list`. Inputs: `text`, `boolean`, `single_option`, `number_range`. `run_command` closes the dialog and runs as the player (so `trigger`, level 0, needs no op). [wiki][jar]

**Clone, buffer dimension, limits**
- `clone from <sourceDimension> <begin> <end> to <targetDimension> <destination>` works from a datapack dimension to the overworld. [jar][probe]
- A void buffer dimension loads with `dimension/<name>.json` = `{"type":"<ns>:<type>","generator":{"type":"minecraft:flat","settings":{"biome":"minecraft:the_void","layers":[],"features":false,"lakes":false}}}` and a `dimension_type` copied from the 26.3 generated `overworld.json` (the 26.3 format uses `attributes`, `timelines`, `default_clock`: never hand-write it). [probe]
- Game rule **`max_block_modifications`**, default **32768**, limits `clone`/`fill`: a 41×6×201 `fill` **fails** (success 0). Slice. [jar][probe]
- A structure is saved from a function: `setblock <p> minecraft:structure_block[mode=save]{mode:"SAVE",name:"<ns>:<path>",posX,posY,posZ,sizeX,sizeY,sizeZ,ignoreEntities:1b}` then `setblock <adjacent> minecraft:redstone_block` in the same function. `place template <ns>:<path> <pos> clockwise_90` right after places it **rotated around `<pos>`, block states included** (`oak_stairs[facing=north]` → `facing=east`). [probe]
- Structure blocks cap each axis at 48 (and `posX/Y/Z` offsets at ±48): tiles of 32×32×32 fit both that cap and the clone limit. Whether `place template` itself is capped by `max_block_modifications` is **unverified**: T3.4b tests a full 32³ tile. [wiki][probe]

**Log bridge lines**
- Every line the datapack prints for the app is `tellraw @s [{translate:"MC.command.<name>",fallback:"/mapcraft <name> %s",with:[{selector:"@s"}]}, …]`, executed **as the player**, so the line carries that player's name and only that player's client logs it. The app drops lines whose player is not the Minecraft username set in Options (`shellWatch.ts` `dispatch`). A new `<name>` also needs its `MC.command.<name>` key in every `resource-pack/assets/mapcraft/lang/*.json`. [code]

**Other commands**
- `particle <name> <pos> <delta> <speed> <count> force|normal <viewers>`. [jar]
- `spectate [<target>] [<player>]` accepts any single entity; the spectator must be in spectator mode. Smoothness with `teleport_duration` is unverified (client only). [jar][wiki]
- Data-driven GameTests exist (`test_instance`, `test_environment` registries, `/test run …`). Not used in v3: the boot harness plus a wait option is enough. [jar]
