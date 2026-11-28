# Mapcraft v3: in-world editor + front redesign

Target: **Minecraft Java 26.3**, the same Tauri 2 app. v3 makes the game itself part of the editor (map data drawn
live in the world, clicks and forms in game), modernizes the building tools, and gives the app one coherent shell.
Rule for the whole plan: every phase ends with a check that proves it works. **No `mapcraft.yaml` schema change.**

Sources: `docs/design/directions.html` (tab *Cinq propositions*: research, audit, P2/P3/P4 mockups),
`docs/design/mapcraft-ui.html` (the design system: tokens, components, composition, Quasar mapping) and the design
discussion of 2026-11-28. Estimated effort: **~42 working days** for one developer.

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
| D14 | Building-tool undo | **One level per player**, through a void buffer dimension `mapcraft_editor:buffer` (one slot per `MC_PlayerID`). Above the verified clone limit: no undo, with a warning. | Per-player undo is something a global-state editor cannot do. |

---

## Phase 1: Verify (≈1 day)

Answer the 26.3 questions the later phases depend on (display entity fields, `interaction` + advancements,
`/dialog`, spectating a display entity, particle viewers, custom dimensions + cross-dimension `/clone`, clone volume
limit). Record the baseline: functional `PASS:` count, sample boot, `pnpm test`.

**Done when:** every question has an answer with a source URL, or "not found"; the baseline is in the state file.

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
The selection box becomes 12 `block_display` bars plus a size label, interpolated (D5). Fill, paintbrush and paste get a
one-level per-player undo (D14).

**Done when:** no `HurtTime` and no `magma_cube` left in either pack; functional tests cover the selection box and undo
(fill → undo → `execute if blocks` equals the original); boot green.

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
- Cutscene playback moves to a display-entity camera with `teleport_duration`, **only if** Phase 1 confirmed it works; otherwise the task is skipped with the reason.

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

P1 (graph of links between elements) · P5 (sentence editor) · progressive disclosure in the 55 advancement criteria
panels · data-driven GameTest migration (the current harness works) · multi-version pack overlays (latest version only,
as in v2) · music attenuation overlay (music has no position data) · any `mapcraft.yaml` schema change.

## Still to verify (Phase 1 answers them)

- Can a player `/spectate` a display entity, and does the view follow its `teleport_duration` interpolation smoothly?
- Exact `/dialog` inline syntax on 26.3, and whether a function (permission level 2) may run `dialog show`.
- Do `player_hurt_entity` / `player_interacted_with_entity` fire on an `interaction` entity in creative mode?
- Cross-dimension `/clone` syntax and the block-count limit (and its game rule) on 26.3.
