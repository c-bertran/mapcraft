# Mapcraft v2: project knowledge

What a worker or the manager needs in order to change the code without rediscovering it. Keep it current:
one line per fact, no history. When a line is wrong, fix or delete it. Last full review: 2026-11-16.

## Stack

- Desktop editor for Minecraft Java adventure maps. Targets **Minecraft Java 26.3 and 26.4**: each map picks its version (Options → General, `mapcraft.yaml` `info.minecraftVersion`), new maps take the latest. A new release is added, the oldest dropped only on the user's decision.
- `app/`: Tauri 2 + Vite 8 + Vue 3.5 + Quasar 2.35 + Pinia 2 + vue-i18n 9 + vue-router 4. TypeScript 6 strict (`noImplicitAny` on). Vitest 5.
- `site/`: Astro 7 + Starlight, en/fr, Pagefind, Vue islands only (no Quasar).
- pnpm 12 workspace (`app`, `site`), Node ≥ 26 (runs `.ts` files directly), Java 25 for the server, Rust/cargo for `app/src-tauri`.
- Windows + Git Bash is the main dev machine; Linux and macOS are release targets.

## Layout

| Path | What lives there |
|---|---|
| `app/src/core/` | Engine: pure TS, no Tauri imports. `mapFile.ts` (schema + yaml), `jar.ts`, `packs.ts`, `export.ts`, `maps.ts`, `shell.ts` (log command parser), `textures.ts`. |
| `app/src/core/gen/<editor>.ts` | One pure generator per editor, plus `<editor>.test.ts` and `__snapshots__/`. |
| `app/src/core/data/registries/<v>.json` | One per supported version, generated from the server jar. Never edit them by hand, and never read them whole. |
| `app/src/core/versions.ts` | Supported versions (newest first), `registriesOf(v)` for generators (version from `map.info`), `activeVersion()` / `activeRegistries()` for the UI (set by `mapStore.setMinecraftVersion`). |
| `app/src/mapData.ts` | The one writer: `loadMapData` / `saveMapData`, the `generators` table, and `userFile` (hand-edited files that survive a regeneration). |
| `app/src/world.ts` | `listWorlds`, `installWorld`, `retargetWorld`, `exportWorld` (Tauri wiring around core). |
| `app/src/env.ts` | Flat `env` built at startup (`initEnv()` in `main.ts`): `os version app appData log date game save resource temp`. |
| `app/src/shellWatch.ts` | Polls `latest.log` every 2.5 s and feeds `core/shell.ts`. |
| `app/src/gameData.ts` | `gameList("block"\|"item"\|"entity_type")`, `textureUrl(id)` (blob URL, cached), `gameTags()`, `gameJar()`. |
| `app/src/builtin/<editor>/` | Editor UI: `main.vue`, `components/`, `lang/{en-US,fr-FR,index}.ts`, `package.json` (editor metadata), and sometimes `shell.ts` (log commands) or `store.ts`. |
| `app/src/builtin/{front,routes,interface}.ts` | Editor registry (`addBuiltin`), routes, and types. |
| `app/src/{pages,components,layouts,store,i18n}/` | App shell. Stores: `global.ts`, `map.ts`, `user.ts`. |
| `app/src-tauri/` | `tauri.conf.json`, `capabilities/default.json` (fs scope), and nearly no Rust (`src/lib.rs`). |
| `datapack/` | The default datapack, embedded in the app (`scripts/build-packs.ts` zips it into `app/src-tauri/resources/`). Namespace `mapcraft`. |
| `resource-pack/` | The default resource pack, embedded the same way. |
| `scripts/` | `boot-test.sh`, `gen-registries.sh`, `gen-sample.ts`, `gen-brush.ts`, `build-packs.ts`. |
| `tests/boot/` | `ok/`, `broken/` (boot-test self-tests), `mapcraft-tests/` (functional datapack tests). |
| `tests/sample-map/mapcraft.yaml` | Fixture that every generator runs on, then boots. |
| `old/` | v1 code, gitignored, **read-only** reference for porting. |
| `TODO.md`, `TESTING.md` | What is left to do, and the manual test checklist (with a *Bugs* table). |

## Contracts

- **Generator:** `app/src/core/gen/<editor>.ts` exports `generate(map: MapData): { datapack?: Record<string, string | Uint8Array>; resourcepack?: Record<string, string | Uint8Array> }`.
  - Paths are relative to the map-data datapack root and the resource pack root.
  - Each generator gets a Vitest snapshot test.
  - Core files use **relative imports with the `.ts` extension** and **erasable TS only** (no `enum`, no parameter properties), so that `node scripts/gen-sample.ts` runs them unchanged.
- **Writer:** `saveMapData(mapDir, data)` does these steps in order:
  1. validates through `parseMap(stringifyMap(data))`;
  2. runs every generator and rejects absolute, `..` or `:` paths;
  3. saves `mapcraft.yaml` atomically (`.tmp` then rename);
  4. wipes each generator's owned folder, except `userFile` matches;
  5. writes `<map>/datapacks/mapcraft-data/` (namespace `mapcraft-data`) and `env.resource/<map pack dir>`.
- **Adding an editor's output:** import its `generate` in `mapData.ts` and add `[generate, 'data/mapcraft-data/<folder>']` to `generators`.
  Also add the editor name to the list in `scripts/gen-sample.ts`. A path written by two generators fails `gen-sample`.
- **Editor UI pattern:** `loadMapData(mapDir)` → mutate `data.<section>` → `saveMapData(mapDir, data)`.
  - `mapDir` = `storeMap.getMapPath().datapack.base` minus the `datapacks/mapcraft-data` tail.
  - Imports: `@/app/mapData`, `@/app/core/...` (there is no `@/core` alias).
- **`mapcraft.yaml`** (`core/mapFile.ts`, valibot `strictObject` everywhere, `version: 2`):
  - `info?{name, minecraftVersion}`
  - `triggers[{id, name, onlyOnce, x1..z2}]`
  - `cutscenes[{id, name, tag, description, duration, position, points[{x, y, z, rx, ry, duration, transition}]}]`
  - `sounds{settings, events[{id, path, kind, …, length?, disc?{description?, comparator=15}, variants}], lists, areas[{id, zone, music?, ambience?, priority?, now?}]}`; a disc needs a map sound with a known `length`.
  - `cutscenes[].actors[].states[{t, data, transition?}]`: `transition` eases the `Pose` toward the next state's `Pose`, absent = jump.
  - `flows[].links[].port`: `yes`/`no` from a condition, `'1'..'N'` from `control.sequence` (`outputs` ≤ 10), none otherwise.
  - `recipes[{name, data}]` and `advancements[{name, data}]`
  - `npcs[{id, name, skin, x, y, z, rx, look, glow, cinematic, zone?, timbre?, entries[{when?, line}], start?{x,y}, lines[{id, x?, y?, speaker, text, voice?, next?, choices[{text, next?, when?, effects}], effects}]}]`; `cutscenes[].actors[].npc?` reuses an NPC's look (not with `rig`).
  - Ids are integers ≥ 1, because generated function and score names use them.
  - The file is hand-editable, so it is a trust boundary. Errors carry the line number (`MapFileError.line`), and a broken file is never overwritten.
  - Any schema change is part of the plan. A breaking change needs `version: 2` plus a migration, and the user's decision.
- **Flow nodes** (`core/flow/nodes/*.ts`): `compile(node, ctx)` gets `ctx.map` (the whole `MapData`). An event fires as `function #mapcraft-data:on/<path>`; add its tag path to the `tags` Set in `core/gen/flow.ts`.
- **NPC runtime** (`core/gen/npc.ts` + `datapack/.../npc/`): per NPC `npc/<id>/{spawn,tick,presence,talk,line/<l>,view/<l>,pick/<l>}`, per map `npc/c/<code>` (a choice's effects + next) and `npc/s/<code>` (the player's reply echoed); `MC_NpcId` on the NPC; scores `#hide<id>` / `#busy<id> MC_Npc` hide the NPC (flow, cutscene actor); default pack calls map data via `built_in/npc/call {fn:"tick"|"load"}` and the bridges `built_in/npc/{view,pick,choice,said}`.
  - Conversations (`npc/conv/`, ticked from `main`): text in the chat, choices below it, selected with the wheel / Z S, confirmed with F, left click, sneak or jump; the player is frozen. Per-player state in scores (`MC_NpcTalk/Line/Sel/N/Said/Slot/Idle/Cam/Shot/Pend`) and tags (`mapcraft.npc.talking`, `.reply`, `.f`…); the anchor/camera/double entities carry the player's `MC_PlayerID` and `own`/`disown` tag them `mapcraft.npc.mine` for one call. Orphans die each tick; a talk ends if its anchor or NPC is gone.
  - Cinematic (`npc.cinematic`, default true, `npc/cine/` + `npc/cam/`): the player spectates an item_display camera; a mannequin double with their skin and gear faces the NPC; over-the-shoulder shots only, side picked once per talk by ray casts (`#mapcraft:npc/camera_pass`). Text never goes through a macro: it is generated per line.
- **Log bridge:**
  - In game, `/mapcraft` commands print `tellraw` lines. The 26.3 client logs them as `[CHAT] …`, with a translate fallback so that they show up even without the resource pack.
  - `core/shell.ts` parses them, and each editor's `shell.ts` handles its own commands.
  - An empty Minecraft username means "accept every player's commands". The app asks for the in-game name when a map opens.
- **Export:** streams with fflate in 1 MiB chunks into a temporary sibling archive, then renames it.
  - `selectFiles` skips `session.lock`, `mapcraft.yaml` and `map.zip` at the root.
  - The caller writes `resources.zip` into the world first.
- **Packs:** `installPacks` installs both embedded packs with the formats of the map's version (registries `data_*` / `resource_*`, from the jar's `version.json`).
  The embedded packs are shared by every version: their source `min_format`/`max_format` span all of them, and an id that only exists in some versions is `required: false` in a tag.
- **Version change:** `retargetWorld` → `setMapVersion` pins the version for that map in `mapData.ts`, so an editor saving an older copy of the document (or an undo) keeps it.
  Never copy vanilla assets into a map; read textures and models on demand from the jar.
- **Legacy maps:** a map with `mapcraft.db` is rejected before anything is written. There is no v1 migration.

## UI conventions

- Aliases: `@/main` (app/), `@/app` (app/src), `@/api`, `@/builtin`, `@/components`, `@/i18n`, `@/layouts`, `@/meta`, `@/pages`, `@/router`, `@/store`, `@/types`.
- Every user-facing string goes in both `en-US` and `fr-FR`. App strings live in `app/src/i18n/<lang>/`, editor strings in `builtin/<editor>/lang/`.
- Keep the existing Vue/Quasar style of the file you touch (Options or Composition API, as the file already does).
- The function editor (`components/editor/`) is CodeMirror 6 with a `StreamLanguage` tokenizer (`mcfunction.ts`, tested); saving stays `.tmp` then rename (`editor.ts`).
- Recipe slots hold `Ing = string | string[]` (several ids, or one `#tag`; a list never mixes a tag). Tag suggestions: `gameTagIds(kind)` in `gameData.ts` (real nested ids; `gameTags()` keys flatten `/`).

## Datapack conventions

- `datapack/pack.mcmeta` and `resource-pack/pack.mcmeta` use `min_format` / `max_format` arrays (the range of every supported version: data `[121, 0]`–`[129, 0]`, resource `[97, 1]`–`[104, 0]`). An integer `pack_format` is rejected.
- `data/minecraft/tags/function/load.json` must keep `"replace": false`.
- GUI buttons run `trigger MC_Gui set N` (no permission needed), and the tick dispatches through `built_in/gui/click`.
  A `click_event` `run_command` that needs op shows a "Confirm Command Execution" screen since 1.21.6, so never use one for GUI buttons.
- Macro `$(x)` prints a double `64.0d` as `64`: set `Pos` with `data modify` after the summon instead of passing coordinates through a macro.
- A `summon` in an unloaded chunk fails silently: spawn from a player's presence (zone), not at load.
- Brushes and `get_block` are generated (`scripts/gen-brush.ts`) or macro-driven. Don't hand-write per-block code; change the generator.
- `spyglass.json` `gameVersion` is the **oldest** supported version, so datapack code only uses what all of them accept.

## Minecraft 26.3 / 26.4 facts (verified)

- 26.3 was released on 2026-09-15. Data pack format 121.0, resource pack format 97.1.
- 26.4 was released on 2026-12-08. Data pack format 129.0, resource pack format 104.0. Adds ice/calcite/snow blocks, the frostbite mob, the freezing effect; removes the `minecraft:intentionally_empty` sound event. The default datapack, editor pack and functional tests pass unchanged on it.
- Chunk palettes (26.x worlds): a block in its default state has no `Properties` at all (`oak_log{}` is `axis=y`, `oak_stairs{}` faces north); a non-default state lists them all. The registries carry `block_defaults` (from `reports/blocks.json`, `scripts/gen-registries.sh`) and the 3D resolver merges them under the stored ones.
- 26.4 chunk NBT: the root `Status` key is now `status` (DataVersion 5136). `core/world/nbt.ts` reads both: a world mixes chunks from both versions until every chunk is rewritten.
- Text components are SNBT (`{text:"x"}`), since 1.21.5. `CustomName:"X"`.
- `jukebox_song`: `sound_event` must be inline `{sound_id:"mapcraft:<path>"}` (resource-pack sounds are not in the `sound_event` registry); `minecraft:jukebox_playable` is the bare song id. It is a dynamic registry: a new song loads at world open only, not on `/reload`.
- Item models: element coordinates -16..32; element rotation on one axis, -45..45 by 22.5 (minecraft.wiki Model). Blockbench imports go to the map resource pack under `assets/mapcraft_rig/` (user assets, never wiped by a save).
- Action bar: about 60 ticks then a fade; the voice `say` line is shown again every 30 ticks.
- `click_event`: `run_command` and `suggest_command` use `command` (no leading `/` needed); `open_url` uses `url`. `hover_event` `show_text` uses `value`.
- SNBT escapes: `\b \f \n \r \s \t \\ \' \" \xhh \uhhhh \Uhhhhhhhh \N{name}`.
- Attributes have no `generic.` prefix (`minecraft:movement_speed`). Entity layout: `attributes:[{id, base, modifiers}]`.
- Armor stand equipment: `equipment:{head, chest, legs, feet, mainhand, offhand, body, saddle}`. `DisabledSlots` is kept (still documented, and the boot test passes).
- `/rotate <target> <rotation>` and `facing <pos>` / `facing entity <e> [eyes|feet]`. `/spectate [<target>] [<player>]`; a bare `spectate` stops.
  - `rotate @s facing entity @p eyes` aims from the executor's anchor: add `anchored eyes`, or a mob looks above the player's head.
- Inline predicates (`execute if predicate {...}`) and advancement conditions use `type` (not `condition`): `{type:"minecraft:entity_properties",entity:"this",predicate:{"minecraft:type_specific/player":{input:{sneak:true}}}}`.
- Skin copy: `item modify` a `player_head` in an item_display with `{type:"minecraft:fill_player_head",entity:"this"}`, read `item.components."minecraft:profile".name`, then `data merge entity <mannequin> {profile:"$(name)"}`.
- Spectator FOV grows ×1.1 while flying; a negative `movement_speed` modifier narrows it. `spectate <e> @s` must be repeated each tick to stay attached.
- Macros: a `$` line must contain a `$(…)` or the function fails to load; `execute if function` passes no macro args (call `with storage` and report through a score).
- Loot tables (vanilla 26.4 jar): an entry's functions are `modifier: {type:…}` (or a list), a pool's conditions `condition: {type:…}`. The old `functions`/`conditions` keys are **ignored without any error**, so the boot test can't catch them. Inline item modifiers: `item modify … {type:"minecraft:fill_player_head",entity:"this"}`.
- NPC building blocks (probe pack `tests/boot/npc-probe`, checked in game on 26.3/26.4, 2026-12-18):
  - `minecraft:mannequin`: player model, `profile:"Name"` / `{name}` / `{texture:"ns:path"}`, `immovable`, `pose`, `main_hand`, `hide_description`. Small `tp` steps animate its legs. `teleport_duration` is dropped on it.
  - Click: a separate `minecraft:interaction` (`width:0.8f,height:2.0f,response:1b`) teleported onto the NPC each tick. As a passenger it sits above the head and the body takes the clicks.
  - Right click → `player_interacted_with_entity`, left → `player_hurt_entity`. Revoke the advancement first in its reward: a reward that fails once leaves it granted and the click dead.
  - `/dialog` (not used any more: it pauses the game and cuts long labels): a `data/<ns>/dialog/*.json` file loads only when the world opens, never on `/reload` (functions naming it then fail to load). Generate dialogs inline: `dialog show @s {type:"minecraft:multi_action",...}`. Buttons: `{type:"minecraft:run_command",command:"trigger <obj> set N"}` (no slash, no op prompt).
- 26.3 renames:
  - `minecraft:chain` → `minecraft:iron_chain`.
  - Game rules are snake_case: `command_block_output`, `max_command_sequence_length`, `send_command_feedback`. Registry `minecraft:game_rule`.
- Recipes (1.21.2+):
  - An ingredient is an id string, a `#tag` string, or an array. A result is `{id, count?, components?}`.
  - `crafting_shaped{category, key, pattern, result}`, `crafting_shapeless{ingredients 1–9, result}`.
  - `smelting{category, cookingtime (required since 26.3-pre1), experience, ingredient, result}`.
  - `smithing_transform{template, base, addition, result}`, `smithing_trim{template, base, addition, pattern}`, `stonecutting{ingredient, result}`.
- Advancements:
  - Item predicates use `items` + `components`.
  - Criteria `data.player` takes bare entity predicates. `isPlayer=true` is only for the nested `minecraft:type_specific/player` editor.
  - The conversion rule for criteria panels is in `app/src/builtin/advancement/CONVERSION.md`.
- Registries 26.3: block 1286, item 1658, entity_type 161, sound_event 1991, mob_effect 40, enchantment 43, trigger_type 58, recipe_type 22.
- Registries 26.4: block 1311, item 1686, entity_type 163, sound_event 2049, mob_effect 41, enchantment 43, trigger_type 58, recipe_type 22.

## Version-bump touch points

Adding a version: `scripts/boot-test.sh` and `scripts/gen-registries.sh` (`VERSION=`, the default = latest), `app/src/core/data/registries/<v>.json` (generated),
`app/src/core/versions.ts` (import + `ALL`, newest first), `max_format` in `datapack/`, `datapack-editor/` and `resource-pack/` `pack.mcmeta` (+ the `mapcraft.minecraft` list),
`node scripts/gen-brush.ts` (block tag over every version), the latest-version strings in `app/src/core/*.test.ts`, and `TESTING.md`.
Dropping one: the reverse, plus `datapack/spyglass.json` and `tests/sample-map/mapcraft.yaml` when they named it.

## Gotchas (Windows and tooling)

- Always run `pnpm test`. It calls `app/run-vitest.mjs`, which switches to the canonical drive-letter case (on `j:\` vs `J:\`, Vitest would load twice).
- `server.jar` and the reports generator leave `libraries/ logs/ versions/` in their working directory, so run them only from inside `.cache/`.
- Reports: run `java -DbundlerMainClass=net.minecraft.data.Main -jar .cache/server/<v>/server.jar --server --reports --output .cache/reports` from inside `.cache/`. Output lands in `.cache/reports/reports/`.
- `boot-test.sh` copies packs to indexed folders (`1-datapack`, `2-datapack`), so two packs with the same folder name both load.
  - The script greps `.cache/run[/<BOOT_RUN>]/server.log` (the server's stdout), prints the bad lines, and ends with `boot OK (<version>)`. Never trust the server's exit code.
  - `--version <v>` downloads and caches that jar (SHA-1 checked) into `.cache/server/<v>/`.
  - Only the first parse error of each function is logged.
- The real checks are the CI commands (`.github/workflows/ci.yml`): func = `BOOT_WAIT='TESTS:DONE' bash scripts/boot-test.sh datapack datapack-editor tests/boot/mapcraft-tests`; runtime = `BOOT_WAIT='RUNTIME:DONE' … datapack tests/boot/runtime-tests`; sample = `node scripts/gen-sample.ts` then `… datapack datapack-editor .cache/sample/datapack .cache/sample/editor-datapack`; overlay = `BOOT_WAIT='OVERLAY:DONE'`. Without `datapack-editor` the func run is all FAIL noise.
- A functional case must print `FAIL:<name>` when it fails: `boot-test.sh` turns red only on a `FAIL:` line, and CI never counts the PASS lines. A PASS-only (or FAIL-only removed) case fails silently.
- The boot test proves that data **loads** on a real server. It doesn't prove in-game behavior: functional cases go in `tests/boot/mapcraft-tests` (`PASS:<name>` / `FAIL:<name>`).
- The functional harness:
  - Tests sit in chunks (0,0) and (1,0); chunk (-1,0) fails at load.
  - Brushes are driven by `execute as <marker tag DrawAll|DrawAir|DrawBlock> at @s run function …/brush/<shape>/<size>/main`.
  - The `gb_table` golden data comes from the unshrunk v1 code; keep it.
- The fs scope covers `$HOME/**` (including dot folders such as `~/.minecraft`) and `$APPDATA/**`. Folders picked outside it may need to be picked again after a restart.
- A Tauri installer build needs NSIS/WiX downloads and `TAURI_SIGNING_PRIVATE_KEY`: it's a user task, not a check.
- Native desktop UI automation is unavailable here, so UI behavior is checked manually by the user (`TESTING.md`).

## Out of scope (on purpose)

Plugins/SDK/CLI · accounts, stats, mail · Minecraft versions other than the latest ·
migration of v1 maps · macOS notarization · mobile · Spyglass in CI. Propose these only if the user asks.
