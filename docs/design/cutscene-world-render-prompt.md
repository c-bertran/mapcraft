# Prompt: rebuild the cutscene world view (2D relief + 3D) for speed

Paste everything below the line into a new conversation, at the root of `j:\mapcraft`, branch `v3`, base `eccbd96`.

---

## Who you are working for

The user wrote Mapcraft alone and knows it deeply.
- Speak to them **in French**, at an expert level, briefly.
- Code, comments, commits and docs are in English.
- Repo `j:\mapcraft`, Windows + Git Bash, no `python` (use node), Node ≥ 26 runs `.ts` files directly.
- Read first:
  - `.agents/skills/mapcraft-dev/project.md` (contracts, UI conventions, gotchas);
  - `docs/design/cutscene-sequencer-plan.md` (sections 0, 5, 6, 7).

## The problem

The cutscene editor (`app/src/builtin/cutscene/`) shows the world under the camera paths in two ways:
- a **2D relief** in `TopView.vue` + `relief.ts`;
- a **3D view** in `WorldView.vue` + `world3d.ts`, built on deepslate.

Both are **far too slow**: the 2D is already slow, and the 3D is unusable. The user's words: *"il faut absolument optimiser ça à l'extrême. Si c'est deepslate on refait de zéro."*

**Decision:**
- **Drop deepslate entirely**: the renderer, the NBT reader, and the `deepslate` dependency in `app/package.json`.
- Build a purpose-made pipeline: worker-based, typed arrays, WebGL2.
- Keep every feature the user has today (list in "Keep").

## Why it is slow today (read the code to confirm; measure before you change anything)

1. **All work runs on the UI thread**: region reading, NBT parsing, meshing, atlas building.
2. **Each chunk is fully parsed twice.**
   - `core/world/region.ts`: `surface()` and `blocks()` each call `NbtRegion.read` + `chunk.getRoot()`.
   - `WorldView.vue` `load()` calls both for every region.
   - The whole chunk NBT is parsed (lighting, block entities, ticks…), although we only need `Status`, `yPos`, `Heightmaps.WORLD_SURFACE` and `sections[].block_states`.
3. **The jar is rescanned for every file.**
   - `gameData.ts:36`: `read: (p) => unzipSync(bytes, { filter })` walks the whole central directory of the client jar (tens of thousands of entries) **for each texture**.
   - `relief.ts` `blockColor()` and `world3d.ts` `image()` call it once per texture, and also decode each PNG through a canvas.
4. **Every block of the area becomes an object in a deepslate `Structure`.**
   - The area is up to 512 × 512 × (surface−8 … key+16).
   - deepslate then meshes it all on the main thread, including hidden blocks.
5. **Each redraw resizes the canvas** (`WorldView.vue:72` sets `canvas.width/height`, which reallocates the drawing buffer) and calls `getComputedStyle`.
   - It redraws **synchronously on every `pointermove`** (`watch([viewPose, size], draw)`), with no rAF coalescing.
   - The SVG overlay re-projects every path point through Vue reactivity on every move.
6. **A reload rebuilds everything.** It reloads on any key `y` change (`WorldView.vue:105`), and there is no cache of meshes or surfaces between reloads.

## Targets (measure them, report the numbers before and after)

**Test data:**
- the real world `%APPDATA%/.minecraft/saves/mapcraft_v2_test`, cutscene 1;
- the 26.3 client jar, `%APPDATA%/.minecraft/versions/<version>/<version>.jar`, where the version is `registries.version` in `app/src/core/data/registries.json`;
- in a test or bench, read those files directly with `node:fs`.

**Area:** 256 × 256 columns around the paths.

| What | Target |
|---|---|
| 2D relief, cold (jar + regions not cached) | < 400 ms to first image |
| 2D relief, warm | < 50 ms |
| 3D, cold, first frame on screen | < 1.5 s |
| 3D, warm (cached meshes) | < 150 ms |
| Orbit / pan / zoom / fly | steady 60 fps, no main-thread task > 16 ms while moving |
| Main thread during a cold load | no long task > 50 ms (everything heavy in a worker) |
| GPU memory, 256² area | < 64 MB |

If a target can't be met, say so with the measured number and the reason. Don't hide it.

## Architecture to build

**One module worker**, `app/src/builtin/cutscene/world/worker.ts`, created with Vite's `new Worker(new URL(…, import.meta.url), { type: 'module' })`.
- The main thread only does Tauri I/O: `readFile` of the region files and the jar. It **transfers** the `ArrayBuffer`s to the worker.
- The worker answers with transferable typed arrays.
- Pure logic lives in `app/src/core/world/` (no DOM, no Tauri, erasable TS, `.ts` relative imports) so that vitest and a node bench can run it.

1. **Jar index** (`core/world/zip.ts`):
   - parse the central directory **once** into `Map<name, {offset, size, method}>`;
   - read one entry with `inflateSync` from `fflate` (already a dependency) on the exact slice.
   - Replace the rescanning `read` in `gameData.ts` with it too, since every editor benefits.
2. **Minimal NBT scanner** (`core/world/nbt.ts`):
   - a streaming reader over a `DataView` that **skips** unneeded tags without allocating them;
   - it extracts `Status`, `yPos`, `Heightmaps.WORLD_SURFACE` and `sections[].{Y, block_states.palette, block_states.data}`;
   - long arrays stay `BigInt64Array` or `Int32Array` pairs, never JS objects per long.
   - Region file: the 8 KiB header, then per chunk the length + compression byte. Inflate with `fflate` (`unzlibSync` or `gunzipSync`, plus type 3 none). Type 4 LZ4 → a clear error, as today.
   - **26.x palette formats are mandatory** (see `region.test.ts` and commit `1fe44dc`):
     - a list of bare id strings;
     - a mixed list of `{"": "<id>"}` and `{id, properties}`;
     - the legacy `{Name, Properties}`.
   - The overworld path is `<world>/dimensions/minecraft/overworld/region/`, with `<world>/region/` as the fallback.
   - Port the existing tests to the new reader and keep them green.
3. **Block resources baked once per jar** (worker, cached in IndexedDB under the jar's size + mtime + version, so the next app start is warm):
   - **Texture array:**
     - every `assets/minecraft/textures/block/*.png` decoded with `createImageBitmap` + `OffscreenCanvas` in the worker;
     - animated textures (`*_still`, taller than wide) keep only frame 0;
     - one layer per 16 × 16 texture → `TEXTURE_2D_ARRAY`, mipmapped, so atlas bleeding disappears;
     - also keep the **average colour per texture** for the 2D relief.
   - **Baked models:**
     - resolve each blockstate's variants and multipart into flat quad lists;
     - resolve parents and `#texture` variables;
     - handle element `from/to`, face `uv`, `rotation` (angle, axis, origin, rescale), variant `x`/`y` rotation, `uvlock` and `tintindex`;
     - store each face's `cullface`;
     - a block is **opaque** when its baked model is a full cube whose six textures have no alpha.
   - **Tints:** fixed grass / foliage / water / birch / spruce colours, as in `core/world/tints.ts`, keyed by `tintindex`.
4. **Meshing per 16³ section, in the worker:**
   - a face is emitted only if its `cullface` neighbour is not opaque, so hidden blocks cost nothing;
   - neighbours across section and chunk borders are looked up;
   - water: top faces only when the block above isn't water, in a separate translucent buffer drawn after the opaque one.
   - Output per section:
     - one interleaved `Int16Array` (position in 1/16 block, layer, uv, tint/shade index), or a compact equivalent;
     - an index buffer;
     - its AABB.
   - Optional: greedy-merge coplanar same-texture full faces. Do it only if the measurements show vertex count is the bottleneck.
5. **WebGL2 renderer** (`components/WorldView.vue` + `world/gl.ts`):
   - one program, one VAO per section, **frustum culling per section**, opaque then translucent pass;
   - simple directional shade per face (Minecraft-like: top 1.0, N/S 0.8, E/W 0.6, bottom 0.5);
   - render **only when something changes**, coalesced with `requestAnimationFrame`;
   - resize the canvas only in the `ResizeObserver`, with the device pixel ratio capped at 2;
   - read the theme colour only when the theme changes.
   - Load progressively: sections nearest the camera path first; the frame draws as sections arrive.
6. **Overlay** (paths, keys, frustum, actors):
   - draw them in GL as line strips plus small billboards; or in a 2D canvas over the GL canvas, redrawn in the same rAF;
   - **no per-frame Vue reactivity**;
   - picking on click by projecting the keys, with a radius of 8 px.
7. **2D relief from the same worker:**
   - per column, the top block from the scanner, coloured with the texture's average colour × tint, shaded against its north neighbour;
   - returned as an `ImageBitmap` (transferable) drawn in `TopView.vue`;
   - no per-block PNG decode on the main thread any more.
8. **Caches:**
   - per region file, keyed by path + mtime, the parsed sections and meshes stay in the worker;
   - changing a key's `y` must **not** reload the world (today it does): only the vertical range may grow, with a lazy load of the missing sections;
   - "Refresh" invalidates by mtime.

## Keep (behaviour the user already has)

- The 2D / 3D switch in the map panel, and the relief on by default.
- Orbit (drag), pan (right drag or Shift + drag), zoom (wheel), fly (WASD / Q E while focused).
- "Camera view": render from `sample(camera, playhead)`, using `cameraViewMatrix` in `world3d.ts` (keep its test), following the preview.
- The overlay of camera and actor paths, keys that can be clicked and the selected key highlighted, the frustum at the playhead, and actor boxes during their presence window.
- The "Refresh" button, the 512 × 512 cap with its note, the error note, the hint text.
- Overworld only (the `shortcut:` comment stays).
- The UI kit and tokens only (`@/app/ui`, `components/cutscene.css`), light and dark themes, every string in `lang/en-US.ts` and `lang/fr-FR.ts`.
- **Fix the mojibake in both lang files:** the `view3d` / `view2d` / `cameraPreview` / `worldHint` line has `?` in place of `·`, `é`, `à`. Write the files as UTF-8.

## How to work

1. **Baseline first:**
   - a node bench, `scripts/bench-world.ts`, run as `node scripts/bench-world.ts`. It times the current pipeline on the real world and jar for the parts that run in node (jar reads, region parse ×2, `Structure` build), and the new one for each stage (index, scan, bake, mesh, relief).
   - Record the numbers in your final message, then commit the bench.
   - In the app, use `performance.mark` / `measure` around load stages, logged once per load.
2. Build bottom-up, with tests in `core/world/*.test.ts`:
   - zip index;
   - NBT scanner;
   - baker: a full cube, a cross plant, a slab, stairs with `y` rotation, grass tint;
   - mesher: face culling between two opaque blocks, across a section border, water top only.
3. **Visual check (required, the checks can't see rendering):**
   - a temporary harness: `app/zz-harness.html`, `app/src/zz-harness.ts` and `app/zz-vite.config.ts`, with `server.fs.allow` on the jar folder and the world folder, and the files loaded with `fetch('/@fs/<absolute path>')` in place of Tauri;
   - mount `WorldView` and `TopView` with cutscene 1 of `mapcraft_v2_test`;
   - screenshot with headless **Edge** (Chrome headless doesn't work here):
     `"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --user-data-dir=<scratch>\edg --window-size=1440,820 --virtual-time-budget=10000 --screenshot=<scratch>\v.png "http://localhost:5199/zz-harness.html"`;
     add `--use-angle=swiftshader --enable-unsafe-swiftshader` if WebGL is blank;
   - **read the PNGs**: textured terrain, path visible, light and dark themes;
   - then delete the three `zz-*` files and stop Vite.
4. **Checks before each commit:**
   - `cd app && node run-vitest.mjs --run`;
   - `node node_modules/vue-tsc/bin/vue-tsc.js --noEmit -p tsconfig.json`;
   - `pnpm install --frozen-lockfile` after removing deepslate;
   - and `grep -rn deepslate app/src` must be empty.

## Rules

- **Commits:**
  - as you go, one per step, with `git commit -m "type(area): summary" -- <paths>` (pathspec always);
  - lowercase imperative, ≤ 72 chars, areas `cutscene`, `app`, `deps`;
  - **no `Co-Authored-By` and no "Generated with"**;
  - never `git add -A`, never push, never touch `old/`, `test_datapack/`, `.claude/`, `docs/prompts/`, `.agents/skills/mapcraft-build/` or `.gitignore`.
- No new dependency (fflate is enough). No three.js, no deepslate.
- Never copy vanilla assets into the repo or the map. Caching derived data in IndexedDB in the app's webview is fine.
- Free the WebGL context and terminate the worker when the component unmounts.

## Final message (in French)

- what changed;
- the bench numbers, before and after, against each target;
- what you couldn't check;
- manual checks in `pnpm dev:app`: `mapcraft_v2_test` → cutscene 1 → 2D relief, then 3D, orbit, fly, camera view, preview playing, Refresh, after an Esc save in game.
