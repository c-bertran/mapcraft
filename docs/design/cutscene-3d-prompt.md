# Codex prompt: cutscene 3D view (phase 4)

Run it with the `mapcraft-dev` skill: `/mapcraft-dev` followed by the text below. Branch `v3`, base `2bdba47`.

---

## Request

Add a **navigable 3D view** of the world to the cutscene editor. It replaces the top-down map on demand, with a "2D / 3D" switch in the same splitter panel. It shows the real blocks **with their vanilla textures**, the camera and actor paths, and a **camera view**: the world rendered from the cutscene camera at the playhead.

This is phase 4 of `docs/design/cutscene-sequencer-plan.md` (read sections 0, 6 and 7 first). Phases 1–3 are done. The 2D relief works on 26.3 worlds since `1fe44dc`.

**The bar for "done":**
- the user opens `mapcraft_v2_test`, cutscene 1, switches to 3D, and sees textured terrain (grass, water, sand, leaves) with the orange camera path over it;
- a grey grid without textures is a failure, even if every check is green.

## What exists, to reuse and not rewrite

- `app/src/core/world/region.ts`: `surface()` reads one region with deepslate `NbtRegion`.
  - It already handles the **26.x formats**:
    - the overworld is in `<world>/dimensions/minecraft/overworld/region/`, and `region/` at the root is the fallback for old worlds;
    - a palette can be a list of bare id strings;
    - a palette can be a mixed list: bare ids wrapped as compounds under the `""` key, and `{id, properties}` compounds;
    - the old format is `{Name, Properties}`.
  - Tests: `region.test.ts`.
- `app/src/builtin/cutscene/relief.ts`: area around the paths (`reliefArea`, capped at 512 × 512), region cache, "refresh".
- `app/src/builtin/cutscene/components/TopView.vue`: 2D view and relief toggle. Its marks and text stay the same pixel size whatever the zoom. Copy that idea for the 3D overlay.
- `app/src/core/gen/cutscene.ts`: `frames()`, `sample()`, `prepare()`. One camera pose per tick, `[x, y, z, yaw, pitch]`, where `y` is the **eye**. Actors use the feet.
- `app/src/gameData.ts`: `gameJar()` (client jar, `files` = the jar's JSON already inflated, `read(path)` = one entry on demand) and `textureUrl()`.
- `deepslate@0.27.2` is installed (MIT). `gl-matrix` comes with it.
- The UI kit (`@/app/ui`) and the tokens (`app/src/ui/tokens.css`).
  - Look at `components/cutscene.css` and `Toolbar.vue` for the editor's style.
  - No raw `<button>` or `<input>`, no hard-coded colours (CSS variables only), light and dark themes both work.
  - Every string goes in `lang/en-US.ts` and `lang/fr-FR.ts` under `seq`.

## deepslate API (0.27.2, checked in `node_modules/deepslate/lib/render/*.d.ts`)

- `new StructureRenderer(gl, structure: StructureProvider, resources: Resources, { chunkSize? })`, then `drawStructure(viewMatrix: mat4)`, `drawGrid(viewMatrix)`, `setViewport()` and `updateStructureBuffers()`.
- `Resources` = `getBlockDefinition(id)` + `getBlockModel(id)` + `getTextureAtlas()` / `getTextureUV(id)` + `getBlockFlags(id)` (`{opaque, semi_transparent, self_culling}`) + `getBlockProperties(id)` / `getDefaultBlockProperties(id)`.
- Construction:
  - `BlockDefinition.fromJson(json)`;
  - `BlockModel.fromJson(json)`, then **`model.flatten(resources)` on every model once they are all loaded**, because parents and texture variables are resolved there;
  - `TextureAtlas.fromBlobs({ 'minecraft:block/stone': Blob, … })`.
- `Structure(size)` + `addBlock(pos, name, properties)`.
- `BlockColors` gives the grass, foliage and water tints.
- **Classic causes of the grey grid**, check all three:
  - models not `flatten`ed;
  - texture ids that don't match the atlas keys (`minecraft:block/<name>`);
  - an atlas built before the textures are read.

## Tasks

| ID | Title | Model | Scope | Deps | Accept |
|---|---|---|---|---|---|
| P1 | **Proof of concept**: render a 48 × 48 area of `mapcraft_v2_test` around the first key of cutscene 1, textured, in a temporary harness. Show the screenshot to the user (put the path in the summary) and **stop the job there** if it is grey. | sonnet | `.cache/dev/3d-poc/**` only (harness, config, screenshot) | — | the screenshot shows textures (read it) |
| T1 | `core/world/region.ts`: `blocks(bytes, bounds, yRange)` returns every non-air block (id + properties) in a box, reusing the palette/longs decoding of `surface()`, without duplicating it. Tests: 26.x formats and properties. | sonnet | `app/src/core/world/region.ts`, `region.test.ts` | P1 | test |
| T2 | `app/src/builtin/cutscene/world3d.ts`: `Resources` built from the jar. The jar's blockstates and models are loaded once and `flatten`ed; the atlas holds only the textures the area needs; flags are `opaque` when the model is a full cube and its texture has no alpha. Cache per session. | sonnet | that file + a pure `world3d.test.ts` on the opaque heuristics and ids | T1 | test + lint |
| T3 | `components/WorldView.vue`: WebGL canvas + `StructureRenderer`; **orbit** (drag), **pan** (right drag or Shift + drag), **zoom** (wheel), **fly** (WASD + Q/E, only while the canvas has focus); overlay of camera and actor paths as lines plus clickable keys, the camera at the playhead as a frustum, actors as boxes; "Camera view" button (renders from `sample(camera, playhead)`, read-only, follows the preview); refresh as in 2D. Vertical range: from the lowest surface in the area −8 to the highest key +16. | sonnet | `components/WorldView.vue`, `components/TopView.vue` (2D/3D switch only), lang files | T2 | lint + build |
| T4 | Pure view-matrix maths in `world3d.ts`: Minecraft pose (yaw 0 = +Z, pitch + = down, eye position) → `mat4`. Test: a point straight ahead projects to the centre, one at yaw +90 to the left (−X). | sonnet | `world3d.ts`, `world3d.test.ts` | T2 | test |
| T5 | Docs: a "3D view" section in the cutscene editor page (en + fr). | haiku | `site/src/content/docs/editors/cutscene.md`, `…/fr/editors/cutscene.md` | T3 | site |

## Mandatory visual check (this is what was missing last time)

Checks do not show rendering. Before accepting T3, the manager **looks** at the result:

1. A temporary harness, deleted afterwards, never committed:
   - `app/zz-harness.html` and `app/src/zz-harness.ts` mount `WorldView` with cutscene 1 of `mapcraft_v2_test`;
   - in place of Tauri, the jar and the region files are loaded with `fetch('/@fs/<absolute path>')`;
   - a temporary Vite config `app/zz-vite.config.ts` sets `server.fs.allow` on the jar's folder (`%APPDATA%/.minecraft/versions/<version>/`) and on the world's folder;
   - start it with `node node_modules/vite/bin/vite.js --config zz-vite.config.ts --port 5199` in the background.
2. Screenshot with headless Edge, which works on this machine (Chrome doesn't):
   `"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --disable-gpu --user-data-dir=<scratch>\edg --window-size=1440,820 --virtual-time-budget=10000 --screenshot=<scratch>\3d.png "http://localhost:5199/zz-harness.html"`.
   If WebGL is empty with `--disable-gpu`, try again with `--use-angle=swiftshader --enable-unsafe-swiftshader`.
3. **Read the PNG.** It is accepted only if the blocks are textured, the path is visible and the light and dark themes are correct. Do one capture in the orbit view and one in "camera view".
4. Stop the Vite server, delete the 3 `zz-*` files, and check that `git status` shows none of them.

## Constraints

- No new dependency: deepslate and gl-matrix are enough. No three.js.
- Never copy vanilla assets to disk or into the map: read them from the jar on demand (see the *Packs* contract in `project.md`).
- WebGL context: free it when the component unmounts (`WEBGL_lose_context`), and don't render in a loop when nothing moves (render on demand).
- Overworld only, as in 2D (`shortcut:` comment already in `relief.ts`).
- Mapcraft commits: `type(area): summary`, **no `Co-Authored-By` and no "Generated with"**.

## User TODOs to put in the summary

`pnpm dev:app` → `mapcraft_v2_test` → cutscene 1 → 3D:
- textured terrain;
- orbit, pan, zoom and fly work;
- the path matches the 2D;
- "Camera view" while playing the preview follows the in-game shot;
- 2D ↔ 3D switches back and forth without a WebGL error in the console.
