# Datapack split: runtime vs editor (T2.1)

Scope: `datapack/data/**` (184 function files). Rule: a published map without the editor must not break or lose a feature, otherwise it is runtime. "decision" = borderline, chosen here.
Result: **158 editor files**, **23 runtime-only files**, **3 split files** (`main`, `install/install`, `install/uninstall`), plus 29 structures and 3 block tags (editor).
Not present: `datapack/data/mapcraft/advancement/` and `predicate/` (`find` finds nothing).

Evidence key: `G` = `app/src/core/gen/*.ts`, `S` = `app/src/builtin/*/shell.ts` + `app/src/core/shell.ts`, `T` = `tests/boot/mapcraft-tests/data/t/function`, `main:N` = line N of `datapack/data/mapcraft/function/main.mcfunction`. Greps run: `grep -rn "mapcraft:built_in/<x>"` over `datapack/`, `G`, `S`, `tests/`, `scripts/`.

## 1. Classification

Entry points: `data/minecraft/tags/function/load.json` -> `mapcraft:install/install`; `tick.json` -> `mapcraft:main`. These tags are the only references to those two functions (`install/uninstall` has no caller at all).

| Path (under `datapack/data/`) | Class | Evidence (who calls it) | Note |
|---|---|---|---|
| `minecraft/tags/function/load.json` | both | is the load entry point | Runtime keeps it; editor pack gets its own `load.json` -> `mapcraft_editor:install/install` |
| `minecraft/tags/function/tick.json` | both | is the tick entry point | Same: editor gets `tick.json` -> `mapcraft_editor:main` |
| `minecraft/tags/block/air.json` | none (dead) | `grep "#minecraft:air"` over datapack, app/src, tests, scripts: no caller | `replace:true` with the vanilla values: a no-op that overrides the tag for the whole world. decision: delete in T2.2 |
| `temp_slot` | none (dead) | `grep -r temp_slot` outside `old/` and `.cache/`: no caller | Stray 5 KB text file, not a pack path. decision: delete in T2.2 |
| `mapcraft/function/main.mcfunction` | both | tick entry (`tick.json`) | Split by line, section 3 |
| `mapcraft/function/install/install.mcfunction` | both | load entry (`load.json`) | Split by line, section 3 |
| `mapcraft/function/install/uninstall.mcfunction` | both | no caller (manual) | Split by line, section 3 |
| `mapcraft/function/tools/cursor.mcfunction` | editor | no caller; it gives the item `custom_data{type:cursor}` that `cursor/main:2-6` tests; no G/S/T reference | Cursor item |
| `built_in/copy/` (14) | editor | `main:18`, `fill/main`, `fill/class/copied`, `fill/class/copied_entity`, `gui/click:28-33`; none in G, S, T | Copy tool |
| `built_in/cursor/` (19) | editor | `main:11,12`, `copy/create`, `selection/angle`, `selection/stop`, `selection/switch_movement`, `gui/menu/action/paintbrush`; none in G, S, T | Cursor entity, raycast, click detection. Summons editor entities (section 3) |
| `built_in/cutscene/main.mcfunction` | runtime | `main:27`; calls `mapcraft-data:cutscene/start` | Player-side playback dispatcher |
| `built_in/cutscene/summon_camera.mcfunction` | runtime | `G cutscene.ts:99,124` | Generated maps call it. Keeps its `Debug` branch (G uses tag `Debug`) |
| `built_in/cutscene/create/` (3: `create`, `add_point`, `delete_point`) | editor | `gui/click:6-8`; they print `/mapcraft cutscene ...`, parsed by `S builtin/cutscene/shell.ts` (cases `create`, `add-point`, `delete-point`) | Log emitters. They end with `gui/tab/cutscene/main` (editor) |
| `built_in/fill/` (18) | editor | `main:17`, `copy/angle/orientation` -> `fill/set_direction`; none in G, S, T | Fill/replace/shape/copy executor |
| `built_in/gui/` (27) | editor | `main:8` (`gui/click`), `cursor/gui`, `cutscene/create/*`, `trigger/create`; none in G, S, T | Tellraw GUI driven by the `MC_Gui` trigger |
| `built_in/instant_tp/` (2) | runtime | `G cutscene.ts:68`; `T case/instant_tp:8` | Generated cutscenes call it |
| `built_in/is_move/main.mcfunction` | editor | `main:29` on `@e[tag=CheckIsMove]`; that tag is added only by `cursor/summon:1`; `MC_IsMove` is read only by `paintbrush/brush/*/main` | decision: editor (no runtime consumer) |
| `built_in/math/` (12) | runtime | `rand`,`reset`: `player/id_gen:1,3`, `install:15`; `sqrt`,`esqrt`: `selection/angle/calc_volume:13,20,27` (editor); `sin`,`cos`,`absolute`,`wrap_angle`,`epow`: internal only; `pow`, `degree_rotation`, `tan`: no caller | decision: whole folder stays runtime (generic API, owner of `MC_Calc`) |
| `built_in/music/` (2) | runtime | `main:24`; `music/main:2` calls `mapcraft-data:music/execute`; `G music.ts` uses `MC_Music`, `MC_MusicTime` | Music playback |
| `built_in/paintbrush/` (59) | editor | `main:14`; `scripts/gen-brush.ts:10-11` generates `brush/**`; `T case/brush_*` (18 cases) | `gen-brush.ts` `DP`, `BRUSH`, `FN` and the `#mapcraft:` filters must follow the move |
| `built_in/player/position.mcfunction` | runtime | `main:4`; sets `MC_PlayerX..Ry` read by `instant_tp` and `G cutscene.ts:64,67` | |
| `built_in/player/id_gen.mcfunction` | runtime | `main:5`; only editor code reads `MC_PlayerID` (no G use) | decision: runtime (brief says player id stays; map logic can key on it) |
| `built_in/player/get_block/` (3) | editor | `fill/main`, `paintbrush/brush/{cube,diamond,sphere}/main`; `T get_block:6`, `T gb_table` (833 calls of `get_block/item`) | Block of the held item. Uses storage `mapcraft:data item_block` (`install:147`) |
| `built_in/selection/` (9) | editor | `main:13`; none in G, S, T | Selection box. Calls `math/sqrt` (allowed) |
| `built_in/targeted_block/` (3) | editor | `cursor/tp/raycast`; none in G, S, T | Raycast |
| `built_in/trigger/main.mcfunction` | runtime | `main:20`; calls `mapcraft-data:trigger/detect` and `/execute`; `G trigger.ts:12,19` | |
| `built_in/trigger/player_gen.mcfunction` | runtime | `main:6` | |
| `built_in/trigger/reset_player.mcfunction` | runtime | no caller | decision: dead; content resets `MC_Trigger`/`MC_LastTrigger`, keep with trigger |
| `built_in/trigger/create.mcfunction` | editor | `gui/click:37`; prints `/mapcraft trigger ...`, parsed by `S builtin/trigger/shell.ts` | Log emitter. Ends with `gui/tab/trigger/main` (editor) |
| `mapcraft/tags/block/{air,bamboo,not_air}.json` | editor | `#mapcraft:air`: `fill/class/filled:2-3`, `fill/class/replaced:2,6-7`, `paintbrush/brush/1/{air,block}`, `paintbrush/brush/{cube,...}/air`, `targeted_block/ray:1-2`; `#mapcraft:bamboo`: `fill/class/replaced:2`; `#mapcraft:not_air`: `paintbrush/brush/*/block`, `gen-brush.ts:13,101`. None in G, S, T | Rename to `#mapcraft_editor:`; `gen-brush.ts` writes `not_air.json` |
| `mapcraft/structures/` (29 `.nbt`: `1`, `2`, `cube_3..11`, `sphere_3..11`, `diamond_3..11`) | editor | no caller (no `place template`/structure reference in datapack, app/src, tests) | decision: editor by content (old brush shapes, superseded by macro `fill`). Candidate for deletion in T2.2 |
| `pack.mcmeta`, `icon.png`, `LICENSE`, `README.md`, `spyglass.json` | both | not functions | Editor pack needs its own `pack.mcmeta` (`min_format`/`max_format` 121), `LICENSE` (GPL), `spyglass.json` |

`built_in/` is mixed (rows above), `install/` is split, `tools/` is editor. Other folders under `data/`: only `minecraft/` and `mapcraft/`, plus the stray `temp_slot` file.

## 2. Scoreboards, storages, other global state

Create line = `install/install.mcfunction`. Shared = used by both sides: created by the runtime load only.

| Objective / storage | Created at | Used by | Side |
|---|---|---|---|
| `MC_Calc` (constants `360`, `-1` set by `math/reset`, run at `install:15`) | :14-15 | runtime: `math/*`, `player/position:5`; editor: `copy/create:8-12`, `copy/angle/calc/border:10-14`, `copy/execution/{a,b,c}`, `selection/angle/calc_volume` | **shared**: runtime load creates it and runs `math/reset` |
| `MC_PlayerID` | :17 | runtime sets: `main:5`, `id_gen:2`; editor reads: cursor, gui, fill, paintbrush, selection, copy; `T case/cursor_id` | **shared** |
| `MC_PlayerX/Y/Z/Rx/Ry` | :18-22 | `player/position`, `instant_tp/main`, `G cutscene.ts:64,67`, `T case/instant_tp`; no editor use (grep) | runtime |
| `MC_PlayerTargetX/Y/Z` | :23-25 | `cursor`, `targeted_block` | editor |
| `MC_IsMove`, `MC_IsMove{New,Old}{X,Y,Z}` | :27-33 | `is_move/main`, `paintbrush/brush/*/main` | editor |
| `MC_CursorClick`, `MC_CursorDist`, `MC_CursorTemp`, `MC_Cursor{X,Y,Z}{1,2}` | :36-46 | cursor, gui, fill, copy, paintbrush, selection; `MC_Cursor{X,Y,Z}{1,2}` also in the `trigger/create` tellraw; `MC_CursorTemp`: `T case/cursor_id` | editor |
| `MC_Volume`, `MC_Volume{X,Y,Z}` | :48-51 | selection, fill, copy | editor |
| `MC_BrushWidth`, `MC_BrushType` | :53-54 | cursor, gui, paintbrush | editor |
| `MC_Progress`, `MC_Direction{X,Y,Z}`, `MC_Fill*` (9) | :56-68 | fill, copy, gui, cursor | editor |
| `MC_Copy*` (21) | :70-90 | copy, fill (`MC_CopyPoint*`) | editor |
| `MC_Trigger` | :92 | `main:6`, `player/position:8`, `trigger/*`, `G trigger.ts:12,19` | runtime |
| `MC_LastTrigger` | :94 | `trigger/main`, `player_gen`, `reset_player` | runtime |
| `MC_SaveTrigger` | :95 | no user besides install/uninstall | runtime (decision: trigger family, dead) |
| `MC_Gui` (trigger type) | :93 | `main:8,9`, `gui/click`, every `trigger MC_Gui set N` click_event | editor |
| `MC_Music`, `MC_MusicTime` | :97-98 | `main:22,23`, `music/*`, `G music.ts` | runtime |
| `MC_Cutscene` | :100 | `main:26`, `player/position:7`, `G cutscene.ts` | runtime |
| `MC_CutsceneSave{X,Y,Z,Rx,Ry}` | :101-105 | `G cutscene.ts:64,67` only | runtime |
| storage `mapcraft:tmp` path `tp` | none (written on the fly) | `instant_tp/main:2-7` | runtime |
| storage `mapcraft:tmp` path `get_block` | none | `player/get_block/{main,item,place}` | editor |
| storage `mapcraft:data` `item_block` | :147 (removed `uninstall:123`) | `player/get_block/item` | editor |
| storage `mapcraft:brush` (`s7`, `s8`, `r`, `q`) | none | `get_block/main`, `get_block/place`, `paintbrush/brush/*/*/main`, `T run:4` | editor |
| bossbar `mapcraft:progress` | :117-120 | `cursor/create_cursor`, `cursor/cutscene_mode`, `cursor/not_selected_cursor`, `fill/main` | editor |
| teams `MC_White`..`MC_NoClip` (10) | :122-141 | `cursor/summon`, `gui/menu/action/{paintbrush,selection,trigger}`, `selection/change_move_specific_angle` | editor |
| forceload `0 0` | :109 | scratch block at `0 -64 0` (`clone 0 -64 0`) in `fill/class/*`, `paintbrush/brush/1/*`, `get_block` | editor |
| player tags `Select`, `Draw`, `MC_Edit`, `Copy`, `CopyZoneCreate` | :111-115 | cursor, selection, paintbrush, copy, fill | editor |
| gamerules (3) | :143-145 | no function reads them | editor (decision: a published map keeps its author's gamerules) |

Editor state moves to the new namespace: `mapcraft:brush`, `mapcraft:data`, `mapcraft:tmp get_block`, bossbar `progress`, block tags `air`/`bamboo`/`not_air` become `mapcraft_editor:`. `mapcraft:tmp tp` stays in the runtime.

## 3. Move list (T2.2)

Move with `git mv` to `datapack-editor/data/mapcraft_editor/function/` (relative layout kept):

- whole folders `built_in/{copy,cursor,fill,gui,paintbrush,selection,targeted_block,is_move}/` (150 files)
- `built_in/cutscene/create/` (3), `built_in/player/get_block/` (3), `built_in/trigger/create.mcfunction` (1)
- `tools/cursor.mcfunction`
- to `datapack-editor/data/mapcraft_editor/`: `tags/block/{air,bamboo,not_air}.json`, `structures/*` (or delete, section 1)

Stay in `datapack/`: `built_in/{instant_tp,math,music}/`, `built_in/cutscene/{main,summon_camera}`, `built_in/player/{position,id_gen}`, `built_in/trigger/{main,player_gen,reset_player}`.

Moved functions rewrite `mapcraft:built_in/` to `mapcraft_editor:built_in/`; calls to runtime functions keep `mapcraft:`. 11 moved files `summon` entities and need the D7 tag `mapcraft.editor`: `copy/angle/summon` (7 summons), `copy/execution/z_copy`, `cursor/create_cursor`, `cursor/summon`, `fill/summon/{compare_entity,x,y,z}`, `selection/angle/summon` (6), `targeted_block/get_coordinates`.

New editor files: `pack.mcmeta`, `data/minecraft/tags/function/{load,tick}.json`, `function/install/{install,uninstall}`, `function/main`.

**`main.mcfunction` split** (keep relative order)

| Lines | Goes to |
|---|---|
| 1-3 header, 4 `player/position`, 5 `id_gen`, 6 `trigger/player_gen` | runtime `main` |
| 8 `gui/click`, 9 `scoreboard players enable @a MC_Gui` | editor `main` |
| 11 `cursor/main`, 12 `cursor/cutscene`, 13 `selection/main`, 14 `paintbrush/main`, 15 `tag @s remove Fill` | editor `main` |
| 17 `fill/main`, 18 `copy/main` | editor `main` |
| 20 `trigger/main`, 22-24 music, 26-27 cutscene | runtime `main` |
| 29 `is_move/main` | editor `main` |

**`install/install.mcfunction` split**

| Lines | Goes to |
|---|---|
| 13-15 (`MC_Calc`, `math/reset`), 17-22 (`MC_PlayerID`, `X`, `Y`, `Z`, `Rx`, `Ry`), 92, 94, 95 (`MC_Trigger`, `MC_LastTrigger`, `MC_SaveTrigger`), 96-105 (music, cutscene) | runtime `install` |
| 23-25 (`PlayerTarget*`), 26-90 (IsMove, Cursor, Volume, Brush, Fill, Copy), 93 (`MC_Gui`) | editor `install` |
| 107-109 forceload, 110-115 tags, 116-120 bossbar, 121-141 teams, 142-145 gamerules, 146-147 storage `item_block` | editor `install` |

**`install/uninstall.mcfunction` split** (mirror)

| Lines | Goes to |
|---|---|
| 3-4 (`MC_Calc`), 6-11 (`MC_PlayerID`..`MC_PlayerRy`), 80-81, 83-94 (trigger, music, cutscene objectives), 124 `datapack disable "file/mapcraft"` | runtime `uninstall` |
| 12-79 (Target, IsMove, Cursor, Volume, Brush, Fill, Copy), 82 (`MC_Gui`), 96-123 (forceload, tags, bossbar, teams, gamerules, storage) | editor `uninstall`, plus `datapack disable "file/mapcraft-editor"` |

Load order: the editor pack loads after the runtime pack (it only reads `MC_Calc` and `MC_PlayerID`). Editor `install` must not create shared objectives nor call `math/reset`.

## 4. Boundary calls

**Runtime -> editor (to remove in T2.2): 8 function calls, all in `main.mcfunction`, plus 2 editor-state lines.** No other runtime file calls an editor function (grep of `function mapcraft:` over every runtime file, call graph checked).

| Where | Calls | Proposal |
|---|---|---|
| `main:8` | `gui/click` | Move to editor `main` |
| `main:11` | `cursor/main` | Move to editor `main` |
| `main:12` | `cursor/cutscene` | Move to editor `main` |
| `main:13` | `selection/main` | Move to editor `main` |
| `main:14` | `paintbrush/main` | Move to editor `main` |
| `main:17` | `fill/main` | Move to editor `main` |
| `main:18` | `copy/main` | Move to editor `main` |
| `main:29` | `is_move/main` | Move to editor `main` (only `cursor/summon:1` adds `CheckIsMove`) |
| `main:9` | `enable @a MC_Gui` (editor objective), not a call | Move to editor `main` |
| `main:15` | `tag @s remove Fill` (editor tag), not a call | Move to editor `main` |

`install.mcfunction` calls only `math/reset` (runtime): no boundary call; its editor objectives/bossbar/teams move per section 3.

Data coupling, not a call: the editor GUI sets player tag `Cutscene` (`gui/menu/action/cutscene:5`, read by `cursor/gui:5`, `cursor/summon:22`, `main:12`); the runtime reads the same tag as "cutscene playing" (`main:26-27`, `G cutscene.ts:52,98,161`). `G cutscene.ts:161` also requires the per-cutscene tag, so no wrong playback today. Proposal: rename the editor tag to `MC_EditCutscene` in T2.2 (optional).

**Editor -> runtime (allowed, information):** `selection/angle/calc_volume:13,20,27` -> `mapcraft:built_in/math/sqrt`. Data reads of `MC_Calc` and `MC_PlayerID` (section 2). No other editor function calls a runtime function.

## 5. `tests/boot/mapcraft-tests` impact

`run.mcfunction` is the load hook (`t:run`). Run as `bash scripts/boot-test.sh datapack datapack-editor tests/boot/mapcraft-tests` (PLAN-v3 line 166).

| Test case | Reference | Needs |
|---|---|---|
| `case/brush_{cube,sphere,diamond}_{3,5}_{all,air,block}` (18) | `mapcraft:built_in/paintbrush/brush/<shape>/<3\|5>/main` | `mapcraft_editor:built_in/paintbrush/brush/...`, tags `#mapcraft_editor:air`/`not_air`, storage `mapcraft_editor:brush` |
| `run.mcfunction:4` | `data merge storage mapcraft:brush {s7,s8}` | `mapcraft_editor:brush` |
| `get_block.mcfunction:6` | `mapcraft:built_in/player/get_block/main {slot:7}` | `mapcraft_editor:built_in/player/get_block/main` |
| `gb_table.mcfunction` (833 calls) | `mapcraft:built_in/player/get_block/item {id:...}` | `mapcraft_editor:built_in/player/get_block/item`; `item_block` storage created by the editor install |
| `case/cursor_id.mcfunction` | no function call; objectives `MC_PlayerID` (runtime), `MC_CursorTemp` (editor) | both packs installed |
| `case/instant_tp.mcfunction:8` | `mapcraft:built_in/instant_tp/main` | unchanged (runtime) |

A runtime-only boot (`datapack` + a runtime test pack) can only keep `instant_tp` and `cursor_id`-style checks on runtime objectives.

## 6. Notes for T2.2

- `scripts/gen-brush.ts` generates `brush/**` and `not_air.json`: update `DP`, `BRUSH`, `FN` and the filters, or the next run restores the old layout.
- `G` references only `mapcraft:built_in/cutscene/summon_camera` and `mapcraft:built_in/instant_tp/main`: both stay runtime, no generator change.
- Editor tick runs `MC_PlayerID`-dependent code; the runtime sets it at `main:5`. If the editor ticks first on tick 1 the id is missing for one tick (harmless).
