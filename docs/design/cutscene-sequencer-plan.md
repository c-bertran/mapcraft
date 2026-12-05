# Cutscene sequencer: code plan

For the `mapcraft-dev` skill (run it as `/mapcraft-dev` with this file as the request).
Branch `v3`. Size **L**. Phases 1 → 3 are one job each, in order. Phase 4 is a separate job, after a go from the user.

Read first:
- `.agents/skills/mapcraft-dev/project.md`
- `docs/prompts/datapack.md` (in-game side rules and verified 26.3 facts)
- the mockup this plan builds: `docs/design/cutscene-mockups/b-vue-dessus.html`. Its logic, in `shared.js`, is a reference to read, not code to copy.

## 0. Where we are (HEAD `3276db3`)

The cutscene module was rebuilt in the last 4 commits. Its state now:

- **Data (`app/src/core/mapFile.ts`):**
  - `cutscenes[{id, name, description, smooth, end, keys[{t,x,y,z,rx,ry,transition}]}]`.
  - `t` is in seconds from the start. `x y z` is the **eye** position, `rx` the yaw, `ry` the pitch.
  - `transition` shapes the way **from this key to the next one** (`sample()` uses `a.transition`).
  - `end` is a variant: `origin`, `last`, or `point{x,y,z,rx,ry}`, where the point is the feet.
  - `migrateCutscene()` (in `parseMap`) converts v1 `points` before validation.
  - `EYE_HEIGHT = 1.62`.
- **Generator (`app/src/core/gen/cutscene.ts`):**
  - It precomputes one absolute camera pose per tick (`frames()`, `sample()`, `prepare()`, with yaw unwrapped).
  - It writes, per cutscene:
    - `init`: the frames into `storage mapcraft:cutscene frames.c<id>`, then sets `MC_CutsceneLen` and the tag `mapcraft.cutscene.ok`;
    - `ready`, `goto`, `leave`;
    - the seeded user files `start`, `during`, `end`.
  - It also writes the editor overlay.
- **Runtime (`datapack/data/mapcraft/function/`):**
  - Public API: `cutscene/play {id}` and `cutscene/stop`.
  - The camera is an `item_display` tagged `mapcraft.cutscene.cam`, with `teleport_duration:3`. The user compared 2, 3 and 4 in game and kept 3.
  - Players **spectate** the camera. Their home (place, rotation, dimension) is saved in `storage mapcraft:cutscene home.p<pid>`.
  - A camera summoned far from frame 0 keeps its own chunk loaded until frame 0 loads: `forceload` in `init`, released in `wait` or `finish`, tag `mapcraft.cutscene.hold`.
  - Scores: `MC_CutsceneId` (instance), `MC_CutsceneNum` (cutscene id), `MC_CutsceneTick`, `MC_CutsceneLen`.
- **Tests:**
  - Boot cases `t:case/cutscene_{start,mid,end,far,far_check}` play cutscene 77.
  - Its generated files are in `tests/boot/mapcraft-tests/data/mapcraft-data/function/cutscene/77/`, rewritten by `node tests/boot/cutscene-fixture.ts`.
  - `cutscene.test.ts` checks that those files match the generator.
  - Baseline: 72 `PASS:`, 0 `FAIL:`.
- **UI (`app/src/builtin/cutscene/`):** a list and a table of keys (`main.vue`, `sidenav`, `option`, `optionModal`, `point`). **It is replaced entirely** in phase 2.

### Verified facts (26.3, this session): use them, don't re-probe

- An entity teleported (or moved through `data … Pos`) into an unloaded chunk can no longer be selected at once.
- Non-player entities have no `Dimension` NBT.
- Macro storage paths work: `$function … with storage mapcraft:cutscene frames.c$(id)[$(t)]`.
- A macro line calling a missing function fails only that line. This is why every map-data call goes through `built_in/cutscene/call`.
- A 230 KB function line loads.
- Macro doubles print as plain decimals and `tp` accepts them (`0.0001`, `12345678.5`).
- The eye of a small armor stand is 0.9875 above its feet. Marker armor stands and `item_display` have the eye at 0.
- Load tags run before chunks are loaded, so probes need `forceload` plus `schedule`.

## 1. Decisions taken by the user (don't reopen)

1. **UI layout = mockup B:**
   - The cutscene list is on the left, the inspector on the right.
   - The centre is a **top-down map** above a **timeline**.
   - All three columns, and the map/timeline split, **resize with `McSplitter`**.
2. **Tracks:**
   - **Camera**: keys, plus **cuts**.
   - **Actors**: any entity type plus SNBT data, with their own keys and a presence window.
   - **Events**: once, or every tick over a span.
3. **Event content:** either a **single inline command** or a **mcfunction file** opened in the editor, both possible for every event.
4. **Actor presence window:**
   - optional `from` / `to`;
   - the default is the whole cutscene;
   - the UI shows a dashed bar for the default and offers a "custom" switch.
5. **`start`, `during`, `end` become fixed events.**
   - They can't be deleted, and their times are fixed: start, every tick, end.
   - They have the same command-or-file choice as any event.
6. **Relief:**
   - first a **2D relief** under the top-down map, read from the world's region files;
   - **later a navigable 3D view**, with a "camera view" preview, in phase 4;
   - the library is **deepslate** (MIT, misode).
7. **Order:** data + runtime → UI → 2D relief → 3D.

## 2. Data model (`mapcraft.yaml`, still `version: 1`)

```yaml
cutscenes:
  - id: 1
    name: Arrivée au village
    description: ''
    end: { mode: origin }                # unchanged: origin | last | point{x,y,z,rx,ry} (feet)
    camera:
      smooth: false
      keys:                              # x y z = eyes
        - { t: 0, x: 118, y: 74, z: -44, rx: -40, ry: 18, transition: linear, cut: false }
        - { t: 7, x: 90,  y: 67, z: 12,  rx: -150, ry: 0, transition: linear, cut: true }
    actors:
      - id: 1                            # integer >= 1, unique inside the cutscene
        name: Garde
        entity: minecraft:villager       # any entity type id except minecraft:player
        data: '{VillagerData:{profession:"minecraft:armorer"}}'   # SNBT compound, or ''
        from: 2                          # optional; default 0
        to: 10                           # optional; number or 'end'; default 'end'
        ai: false                        # default false -> NoAI:1b
        silent: true                     # default true
        invulnerable: true               # default true
        gravity: true                    # default true; false -> NoGravity:1b
        keys:                            # x y z = feet (entity position)
          - { t: 2, x: 140, y: 64, z: -22, rx: 90, ry: 0, transition: linear }
    start: {}                            # {} = runs start.mcfunction; { command: '…' } = runs that command
    during: {}                           # same, every tick of the cutscene
    end_hook: {}                         # same, when a viewer leaves (named end_hook: `end` is the end mode)
    events:
      - id: 1                            # integer >= 1, unique inside the cutscene
        name: Cloche
        t: 4                             # seconds
        to: 6                            # optional: present = every tick from t to `to` inclusive; number or 'end'
        command: 'playsound minecraft:block.bell.use master @s ~ ~ ~ 1 0.8'   # optional: absent = file event/<id>.mcfunction
```

**Validation:**
- valibot `strictObject`, like the rest of the file;
- `transition` is one of `linear`, `ease`, `ease_in`, `ease_out`, `ease_in_out` (the names `curveOf` already accepts);
- `command` is a non-empty single line without a leading `/`;
- `data` is `''` or a string that starts with `{` and ends with `}`;
- `entity` matches `^[a-z0-9_.-]+:[a-z0-9_./-]+$` and is not `minecraft:player`;
- `to >= t` when both are numbers.

**Migration** (extend `migrateCutscene`, which runs on raw YAML before `safeParse`):
- v1 `points`: what it already does, with `keys` landing in `camera.keys`.
- The current flat format: `keys` / `smooth` at the cutscene level move to `camera: {smooth, keys}`, and each key gets `cut: false`.
- Missing `actors` or `events` → `[]`. Missing `start`, `during` or `end_hook` → `{}`. The existing `start/during/end.mcfunction` user files keep their paths, so nothing is lost.
- Keep the existing migration tests and add one per new case.

`project.md` must be updated at *Finish*: its `cutscenes[...]` contract line is already stale.

## 3. Runtime design (`datapack/`, namespace `mapcraft`)

Keep everything that exists, and add the following.

**Frames:**
- An entry is `{p:"x y z yaw pitch"}`. It may also carry:
  - `e:1b`: this tick has spawns or one-shot events;
  - `c:1b`: this tick is a camera cut.

**Cut:**
- At a `c` frame, the camera must **not** slide: set the camera's `teleport_duration` to 0 before the `tp`, then back to 3 on the next tick.
- Boot test: duration 0 on the cut tick, 3 the tick after.
- **Client check (user TODO):** no visible slide.
- If the client still slides, the fallback is this: at a cut, summon a new camera at the cut pose, copy its scores and tags, re-`spectate` the viewers, and kill the old one. Write the fallback only if the user reports a slide.

**Dispatch:**
- `frame` (a macro with `id`, `t`) also runs `$execute if data storage mapcraft:cutscene frames.c$(id)[$(t)].e run function mapcraft:built_in/cutscene/call {id:$(id),fn:"tick/$(t)"}`.
- Generated `tick/<t>` runs as the camera, at the camera.

**Actors:**
- Spawn: from `tick/<t>`, `execute positioned <x> <y> <z> rotated <yaw> <pitch> summon <entity> run function mapcraft-data:cutscene/<id>/actor/<aid>/spawn`.
  - Probe `execute … summon … run function` on 26.3 first, in `.cache/probe/`.
  - Generated `spawn` runs as the new entity, in this order:
    1. `data merge entity @s <user data>`, when `data` isn't empty;
    2. `data merge entity @s {…flags…}`: `NoAI:1b` unless `ai`, `Silent:1b`, `Invulnerable:1b`, `NoGravity:1b` when `gravity: false`, `PersistenceRequired:1b`, and `teleport_duration:3` for `*_display` types;
    3. `tag @s add mapcraft.cutscene.actor`;
    4. the scores: `MC_CutsceneId` from `#id MC_CutsceneId`, `MC_CutsceneNum` = cutscene id, new objective **`MC_CutsceneActor`** = actor id, `MC_CutsceneTick 0`, `MC_CutsceneLen` = its last frame index.
  - Tags come after the user data, because `data merge` replaces `Tags`.
- Actors are runtime entities: **never** tag them `mapcraft.editor`, or the editor guard kills them in published maps.
- Motion:
  - `init` also loads `storage mapcraft:cutscene actors.c<id>.a<aid>`: one `{p:"…"}` per tick of the actor's window, index 0 = spawn tick.
  - Camera `tick`, after the frame: `execute as @e[tag=mapcraft.cutscene.actor] if score @s MC_CutsceneId = #id MC_CutsceneId run function mapcraft:built_in/cutscene/actor/tick`.
  - `actor/tick`: tags itself seen, adds 1 to its tick, is **killed** past `MC_CutsceneLen`, otherwise teleports through a macro `with storage … actors.c$(c).a$(a)[$(f)]`.
- Cleanup:
  - `finish` kills the instance's actors.
  - `main` kills actors not seen this tick (orphans), the same way it handles orphaned viewers, then removes the seen tag.
- Spawn in an unloaded chunk fails: the actor is skipped. Test it. The docs say actors must be near the camera, within the viewers' view distance.

**Events:**
- One-shot events go in `tick/<t>`: `execute as @a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId at @s run <command | function mapcraft-data:cutscene/<id>/event/<eid>>`.
- Span events and `during` go in generated **`each`**, called by `view` (as each viewer) instead of `during` today.
  - Each line is `execute if score #t MC_CutsceneTick matches A..B run …`.
  - `during` is `0..Len`.
- `start` / `end_hook`: generated **`on_start`** and **`on_end`**, called by `join` and `leave` instead of `start` and `end`. Each holds the inline command, or `function mapcraft-data:cutscene/<id>/start` (or `/end`).
- The user files are `start`, `during`, `end` and `event/<eid>.mcfunction`, seeded with a comment.
  - **`app/src/mapData.ts` `userFile` regex** becomes `cutscene\/\d+\/(start|during|end|event\/\d+)`. This is a shared file: the manager owns it.
  - Known limit: the file of a deleted event stays on disk.

**Housekeeping:**
- `forget` also removes `actors.c<id>`.
- `install` adds `MC_CutsceneActor`.
- `uninstall` removes `MC_CutsceneActor` and `storage mapcraft:cutscene actors`.

**Rule:** `grep -rn mapcraft_editor datapack/` stays empty.

## 4. Generator (`app/src/core/gen/cutscene.ts`)

**Shots and cuts:**
- A key with `cut: true` starts a new **shot**.
- Inside the previous shot, the camera holds the last key before the cut until the cut's `t`.
- `smooth` (Catmull-Rom) never crosses a cut: sample each shot separately.
- The cut frame gets `c:1b`.

**Actors:**
- Same `prepare` and `sample` (no smoothing), from `max(from, first key t)` to `min(to, cutscene end)`.
- Before the first key, the actor stands at that key. After the last key, it stays at the last key.

**Ticks:**
- `tick = Math.round(t * 20)`.
- The length is still the last camera key.
- Events after the end are dropped, with a comment line in the generated file.

**Generated files:**
- Generator output (rewritten on each save): `init`, `ready`, `goto`, `leave`, `on_start`, `on_end`, `each`, `tick/<t>`, `actor/<aid>/spawn`.
- User files (seeded once): `start`, `during`, `end`, `event/<eid>`.

**Overlay (`mapcraft_editor_data`):**
- Camera bars stop at cuts.
- Actor paths use one colour per actor, with a label on their first key.

**Tests:**
- Update the snapshot, `cutscene.test.ts` and `mapFile.test.ts`.
- Unit tests, one each:
  - a cut holds then jumps;
  - smooth doesn't cross a cut;
  - the actor window defaults to the whole cutscene;
  - a span event becomes `matches A..B`;
  - an inline command lands inline, a file event calls the user file;
  - the display `teleport_duration` flag is set.
- Extend `tests/boot/cutscene-fixture.ts` (cutscene 77) with one actor, one cut, one one-shot event and one span event. Rerun it.
- `tests/sample-map/mapcraft.yaml`: one cutscene that uses every field.

## 5. UI (`app/src/builtin/cutscene/`, mockup B)

**Layout:**
- `McSplitter` horizontal, `autoSaveId="cutscene.h"`: list | centre | inspector.
- Inside the centre, `McSplitter` vertical, `autoSaveId="cutscene.v"`: map | timeline.
- Default sizes: list 15 %, inspector 22 %, timeline 35 %.

**Files:**
- `main.vue`: data, selection, persistence. Keep the existing pattern: `loadMapData`, mutate, `saveMapData`, debounced.
- `components/`:
  - `CutsceneList.vue`, which replaces `sidenav`;
  - `Toolbar.vue`;
  - `TopView.vue`;
  - `Timeline.vue`;
  - `Inspector.vue`, plus `KeyForm.vue`, `ActorForm.vue`, `EventForm.vue` and `CutsceneForm.vue`.
- Delete `option.vue`, `optionModal.vue`, `point.vue` and `sidenav.vue`.
- Pure logic goes in **`timeline.ts`**, with `timeline.test.ts`:
  - t↔x conversion;
  - snapping to the tick (0.05 s);
  - the ruler step for a zoom level;
  - stacking event labels on two lines when they overlap (see `instants()` in the mockup);
  - clamping.
- Preview poses reuse `sample`, `prepare` and `frames` from `@/app/core/gen/cutscene`. Don't duplicate them.

**Timeline:**
- A ruler in seconds. A click or drag on the ruler moves the playhead.
- The area after the end is hatched.
- Rows:
  - Camera: diamonds, red "cut" marks, segments that don't cross cuts;
  - an "Actors" group with a "+ add" button, one row per actor, showing a presence bar (dashed when it is the default) with its keys;
  - an "Events" group with "+ add", one "one-shot" row of flags (`start` and `end` fixed), then one row per span event (`during` fixed).
- Dragging a key or flag moves it, snapped to the tick. Sort the keys on drop.
- Zoom with Ctrl + wheel and the − / + buttons, 20–300 px/s.
- Keys: Space plays the preview, K adds a key at the playhead on the selected track (camera by default), Delete removes.

**TopView:**
- An SVG, north up (screen x = world x, screen y = world z), with a chunk grid.
- The camera path is sampled per tick and broken at cuts. Actor paths are dashed, in their colours.
- Keys can be clicked. The camera at the playhead is a triangle oriented by yaw (`dx = -sin(yaw)`, `dz = cos(yaw)`). Visible actors are boxes.
- It has a **Relief** toggle (phase 3) and a "Refresh" button.

**Inspector:**
- Nothing selected, or Options: name, description, duration (read-only), the end mode as a 3-way segmented control plus the point fields, and the play and stop commands with a copy button.
- Key: time (s, plus its tick), position, rotation, transition. Camera keys add "cut".
- Actor: name, entity (`McCombobox` over `gameList('entity_type')`), SNBT data (monospace textarea), presence ("whole cutscene" / "custom" with from / to), the ai / silent / invulnerable / gravity switches, and "add key at playhead".
- Event:
  - "once" / "every tick";
  - from / to;
  - "command" / "mcfunction file". The file option has an "Open in editor" button using `openFunction`, as `main.vue` does now.
  - Fixed events show their timing as text and can't be deleted.
- "Play in game" button: there is no app → game channel. It copies `function mapcraft:cutscene/play {id:N}` to the clipboard and shows a toast.

**In game (`shell.ts`, existing `add_point` bridge line):**
- If a key is "armed" (the inspector button "Take my in-game position" arms it; Esc disarms), the next in-game point **replaces** that key's position and rotation.
- Otherwise it **adds** a key at the playhead on the selected track.
- Actor keys get `y - EYE_HEIGHT`, because the bridge sends the eyes.

**Strings:** every string in `lang/en-US.ts` and `lang/fr-FR.ts`. The French texts of the mockup are the reference wording.

## 6. 2D relief (phase 3)

- **Dependency:** the manager adds `deepslate@0.27.2` (MIT). Pin it: 0.27.3 is under 2 weeks old. Commit `chore(deps): add deepslate`.
- **`app/src/core/world/region.ts`** (pure, tested): `surface(regionBytes, bbox) → { x0, z0, w, h, top: Int16Array, block: string[] }`.
  - Parse the region and chunks through deepslate's `NbtRegion.read(Uint8Array)` and `region.findChunk(x, z)`. Check the chunk API names in the installed version.
  - Skip chunks whose `Status` isn't `minecraft:full`.
  - Height:
    - from `Heightmaps.WORLD_SURFACE`: 9-bit entries, 7 per long, entries never span two longs;
    - `y = value - 1 + minY`, where `minY = yPos * 16`.
  - Block:
    - from `sections[].block_states`;
    - `bits = max(4, ceil(log2(palette.length)))`, no data when the palette has 1 entry;
    - `index = (y&15)*256 + (z&15)*16 + (x&15)`;
    - watch the signedness of the long arrays.
  - Handle region compression types 1 (gzip) and 2 (zlib). For 3 (none) and 4 (lz4), follow what deepslate supports, otherwise return an "unsupported compression" error the UI shows.
  - Test: build a tiny region in the test (deepslate can write NBT), then check `top` and `block` for a few columns.
- **`app/src/core/world/tints.ts`** (pure, tested): fixed tints for the blocks whose texture is grey.
  - Grass: `grass_block`, `short_grass`, `tall_grass`, `fern`, `large_fern`, `sugar_cane`, `vine`, `lily_pad` → `0x91BD59`.
  - Leaves → `0x77AB2F`, except birch `0x80A755` and spruce `0x619961`.
  - Water → `0x3F76E4`.
- **`app/src/builtin/cutscene/relief.ts`** (UI side):
  - It reads `<mapDir>/region/r.<rx>.<rz>.mca` with `@tauri-apps/plugin-fs` `readFile`. Overworld only. `shortcut: overworld only, add a cutscene dimension when someone needs it`.
  - Area: the chunks within 48 blocks of the camera and actor paths (a corridor, so a long path costs its length, not its bounding box), drawn as one relief image per region.
  - Colours:
    - the average colour of the block's texture, through `textureUrl` from `gameData.ts` and a canvas, trying `<id>_top`, then `<id>`, then `<id>_side`, times the tint;
    - cached per block for the session;
    - unknown blocks are grey.
  - Shading: like a Minecraft map, comparing each column with its north neighbour (higher ×1.12, lower ×0.82).
  - Output: a data URL drawn as an SVG `<image>` in `TopView` (`image-rendering: pixelated`).
  - Cache per region file; "Refresh" rereads.
  - Hint text: the world on disk lags the game, and in single player opening the pause menu (Esc) saves.
  - Verify that reading a region file while the game has the world open works on Windows. If it doesn't, report it, and don't try a workaround.

## 7. 3D view (phase 4, separate job, after the user's go)

- **Proof of concept first:**
  - deepslate `StructureRenderer` with block definitions, models and a texture atlas read from the client jar (`gameJar()`; `core/jar.ts` already opens it);
  - draw the relief area's blocks, with orbit and fly controls (gl-matrix comes with deepslate);
  - show it to the user before integrating.
- **Then:**
  - a 3D tab in place of the top-down map, using the same splitter;
  - camera and actor paths as lines, keys you can pick;
  - a **"camera view"** that renders from `sample(camera, playhead)`: the shot preview without the game.

## 8. Tasks

| ID | Title | Model | Scope | Deps | Accept |
|---|---|---|---|---|---|
| P1 | Probe `execute positioned … summon <type> run function` and data merge, plus `teleport_duration` 0→3 on an `item_display` | manager | `.cache/probe/cutscene-v2/` | — | probe prints `PROBE:` lines; record the facts |
| T1 | Schema + migration | sonnet | `app/src/core/mapFile.ts`, `app/src/core/mapFile.test.ts`, `app/src/palette.test.ts` (fixture only) | — | test |
| T2 | Generator: shots/cuts, actors, events, overlay | sonnet | `app/src/core/gen/cutscene.ts`, `cutscene.test.ts`, `__snapshots__/cutscene.test.ts.snap`, `tests/boot/cutscene-fixture.ts`, `tests/boot/mapcraft-tests/data/mapcraft-data/**`, `tests/sample-map/mapcraft.yaml` | T1 | test + sample |
| I1 | `userFile` regex | manager | `app/src/mapData.ts` | T2 | test + lint |
| T3 | Boot cases first: actor spawn/move/kill, actor orphan cleanup, one-shot event, span event, cut duration 0→3, `on_start`/`on_end` | sonnet | `tests/boot/mapcraft-tests/data/t/function/**` | T2 | the new cases FAIL on HEAD |
| T4 | Runtime: dispatch, actors, cut, `each`/`on_start`/`on_end`, install/uninstall | sonnet | `datapack/data/mapcraft/function/**` | T3, P1 | func (≥ 72 + new PASS, 0 FAIL) + sample + isolation grep |
| T5 | `timeline.ts` pure logic + tests | sonnet | `app/src/builtin/cutscene/timeline.ts`, `timeline.test.ts` | — | test |
| T6 | UI B: splitters, list, toolbar, TopView (without relief), Timeline, Inspector + forms; delete the old components | sonnet | `app/src/builtin/cutscene/**` except `shell.ts`, `timeline.ts` | T1, T2, T5 | lint + build |
| T7 | In-game point: armed replace / add on selected track | sonnet | `app/src/builtin/cutscene/shell.ts`, plus the arming state in `main.vue` (coordinate: run after T6) | T6 | test + lint |
| D1 | `chore(deps): add deepslate@0.27.2` | manager | `app/package.json`, `pnpm-lock.yaml` | T6 | `pnpm install --frozen-lockfile` + test |
| T8 | Region surface reader + tints | sonnet | `app/src/core/world/**` | D1 | test |
| T9 | Relief in TopView: read, colour, shade, cache, refresh, hint | sonnet | `app/src/builtin/cutscene/relief.ts`, `components/TopView.vue`, lang files | T8 | lint + build |
| T10 | Docs: editor page (tracks, actors, events, cuts, relief) and runtime API | sonnet | `site/src/content/docs/editors/cutscene.md`, `site/src/content/docs/fr/editors/cutscene.md` | T4, T9 | site |

Run P1 before T4 starts. Run T5 in parallel with T1–T4.

**Commits:** one per task, in the user's style, for example:
- `feat(gen): split cutscene camera into shots at cuts`;
- `feat(datapack): spawn and move cutscene actors`;
- `feat(cutscene): timeline sequencer with top-down map`;
- `feat(cutscene): 2d relief from region files`.

## 9. User TODOs (in game / desktop, after each phase)

1. **Phase 1**, `/reload`:
   - a cutscene with a cut: the camera jumps, with no slide;
   - an actor appears at `from`, moves smoothly, and disappears at `to` or at the end;
   - a villager actor looks the right way: check whether `tp` turns its head as well as its body, and record the result as a fact;
   - an `item_display` actor moves smoothly;
   - `/function mapcraft:cutscene/stop` mid-cutscene: the last viewer to stop ends the instance, its camera and actors disappear at once;
   - events fire at their time; `during` runs every tick.
2. **Phase 2**, `pnpm dev:app`:
   - each splitter drags and keeps its size after a restart;
   - dragging keys snaps to ticks;
   - the preview plays;
   - "Take my in-game position" replaces the armed key.
3. **Phase 3**: the relief matches the world near the path; Esc in game, then "Refresh", shows a fresh change.

## 10. Out of scope here

- Dialogue, audio and animation tracks (rigs, lips, eyes) belong to later jobs.
- No app → game channel: "play in game" copies the command.
- The in-game editing of keys (step 3 of the roadmap: point dialogs, delete point, preview from the playhead) is a later job.
- Undo and redo in the timeline.
