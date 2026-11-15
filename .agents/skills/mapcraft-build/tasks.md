# Backlog

Roles (prompt guidance, not installed agent types): **GP** = general development; **BE** = build engineering; **VUE** = Vue; **TS** = TypeScript; **RS** = read-only research with sources recorded under Verified facts.

Each task: work type · role · scope · depends on · **acceptance** (the advisor runs it). Use the inherited runtime model; work types are not model names.
Skip vendored code everywhere: `old/app/src/app/codemirror/node_modules`, `old/app/src/public/aceEditor`.

---

## Phase 1: Foundation

**T1.1 Repo skeleton**: mechanical · GP · scope: `datapack/ resource-pack/ .gitignore` · deps: none
Copy `old/datapack` → `datapack/` and `old/resource-pack` → `resource-pack/`, without their `.git`, `.github` and `.gitattributes` (the root ones apply).
Add to `.gitignore`: `node_modules/ dist/ .cache/ target/ app/src-tauri/target/ app/src-tauri/resources/*.zip`.
**Accept:** `test -f datapack/pack.mcmeta && test ! -d datapack/.git && test ! -d resource-pack/.git`

**T1.2 Boot test script**: implementation · BE · scope: `scripts/boot-test.sh tests/boot/` · deps: T1.1
`scripts/boot-test.sh <datapack dir>... [--version 26.3]`: downloads `server.jar` via piston-meta into `.cache/server/<version>/` (once, checks SHA-1), makes a fresh world in `.cache/run/`, copies the datapacks, writes `eula=true` and a flat, offline `server.properties`, starts the server, waits for `Done (` (timeout 180 s), stops it (`kill`), and **exits 1** if the log matches `Failed to load datapacks|Registry loading errors|Failed to parse |Failed to load function|Error reading pack metadata|FAIL:` (allowlist `No key layers in MapLike`). Prints the matching lines. Never trust the server's exit code.
Add `tests/boot/ok/` (a minimal valid pack, format 121.0) and `tests/boot/broken/` (one bad function).
**Accept:** `bash scripts/boot-test.sh tests/boot/ok` exits 0 **and** `bash scripts/boot-test.sh tests/boot/broken` exits 1.

**T1.3 Registries generator**: implementation · BE · scope: `scripts/gen-registries.sh app/src/core/data/` · deps: T1.2
Run `java -DbundlerMainClass=net.minecraft.data.Main -jar server.jar --server --reports` on the cached jar, and keep only what the editors need: blocks, items, entity types, sound events, mob effects, enchantments, advancement trigger types, recipe types. Also store `version`, plus the `data_major/minor` and `resource_major/minor` from the jar's `version.json`. Output: `app/src/core/data/registries.json`, sorted, pretty-printed.
**Accept:** `node -e "const r=require('./app/src/core/data/registries.json'); if(r.block.length<1000||!r.item.length||!r.version) process.exit(1)"`

**T1.4 CI workflows**: mechanical · GP · scope: `.github/workflows/` · deps: T1.2, T1.3
`ci.yml` (on push/PR: app tests + build, path-filtered) and `boot.yml` (Java 25 temurin, `bash scripts/boot-test.sh datapack`, path-filtered on `datapack/**`, `app/**`, `scripts/**`). Both call the scripts; no logic copied into the YAML.
**Accept:** the advisor reads both files. The jobs only call `scripts/` and `npm` commands.

**T1.5 Baseline boot (advisor, no worker)**: deps: T1.2
Run `bash scripts/boot-test.sh datapack`. Save the error lines to the state file under *Phase 2 to-do*. Red is expected.

---

## Phase 2: Default datapack → 26.3   (scope for every task: `datapack/` + `tests/boot/` + `scripts/gen-*`)

**T2.0 Verify formats**: mechanical · RS · scope: none · deps: none
Verify on minecraft.wiki / misode.github.io/changelog for 26.3, with an exact field name and source URL for each:
- armor stand `ArmorItems`/`HandItems` → ?, `DisabledSlots` → ?
- attribute ids without `generic.`
- whether SNBT text accepts `╔`-style unicode escapes (used in the GUI menus)
- `CustomName` as SNBT text
- `/rotate` syntax
- whether old `.nbt` structures are auto-upgraded on load
- `spectate` syntax
- recipe ingredient/result format and the `smithing` types (for Phase 5)
**Accept:** every item answered or marked "not found". The advisor writes the answers to *Verified facts*.

**T2.1 Pack metadata + tags**: mechanical · GP · deps: T1.1
`pack.mcmeta` → `"min_format":[121,0],"max_format":[121,0]` (no integer `pack_format`). `spyglass.json` → `"gameVersion": "26.3"`. `data/minecraft/tags/function/load.json` → `"replace": false`.
**Accept:** `grep -q min_format datapack/pack.mcmeta && grep -q '"replace": false' datapack/data/minecraft/tags/function/load.json`

**T2.2 Text components**: mechanical · GP · deps: T2.0, T2.1
In every `.mcfunction` with `clickEvent`, `hoverEvent`, `CustomName:'` or `custom_name='`: `clickEvent` → `click_event`, `hoverEvent` → `hover_event`. For `run_command`/`suggest_command`, `value` → `command` and drop the leading `/`. `open_url` uses `url`. `show_text` uses `value`. `CustomName:'{"text":"X"}'` → `CustomName:"X"`. Give one before/after example per rule from the real files.
**Accept:** `! grep -rE "clickEvent|hoverEvent|CustomName:'|custom_name='" datapack/data`

**T2.3 Entities + attributes**: mechanical · GP · deps: T2.0, T2.1
Drop the `generic.` prefix from attribute ids. Apply the verified armor-stand equipment/slots names in `cutscene/summon_camera.mcfunction`.
**Accept:** `! grep -rE "generic\.|ArmorItems|HandItems" datapack/data`

**T2.4 Boot green**: implementation · GP · deps: T2.2, T2.3
Loop on `bash scripts/boot-test.sh datapack`, fixing every reported line until it passes. Fix formats only; keep behavior.
**Accept:** `bash scripts/boot-test.sh datapack` exits 0.

**T2.5 Functional test harness**: implementation · GP · scope: `tests/boot/mapcraft-tests/` · deps: T2.4
Add a test datapack whose `load` function runs Mapcraft functions near a marker and checks the world state with `execute if block` / `execute if blocks`. It prints `FAIL:<name>` (the boot test catches it) or `PASS:<name>`. Start with cases for get_block (slot 7/8 → setblock) and the cube/sphere brushes, run against the **current** (unshrunk) code so the tests prove the shrink is equivalent.
**Accept:** `bash scripts/boot-test.sh datapack tests/boot/mapcraft-tests` exits 0 and the log shows `PASS:` lines.

**T2.6 get_block → macro**: implementation · GP · deps: T2.5
Replace `player/get_block/slot7b|slot8b` with one macro function plus an item→block map in storage (created at install; the 7 cases from `old/datapack/gen/slotGen.mjs`). Update the callers. Delete `datapack/gen/slotGen.mjs`.
**Accept:** the T2.5 command exits 0, and `! ls datapack/data/mapcraft/function/built_in/player/get_block/slot7b.mcfunction`.

**T2.7 Paintbrush → fill**: implementation · GP · deps: T2.6
Cube brushes → one macro `fill` per mode (all / air / block). Sphere and diamond → one `fill` per row, generated by `scripts/gen-brush.ts` (committed). Keep the existing modes and sizes.
**Accept:** the T2.5 command exits 0, and `find datapack -name '*.mcfunction' | xargs cat | wc -l` is below 8000.

**T2.8 Cursor ID + rotate**: implementation · GP · deps: T2.7
Replace the `attributes[0].base` round trip with `scoreboard players operation`. Replace `instant_tp/r*` with `/rotate` where equivalent.
**Accept:** the T2.5 command exits 0, and `! grep -r "attributes\[0\].base" datapack/data`.

---

## Phase 3: Tauri shell   (scope: `app/` unless stated)

**T3.1 Scaffold**: implementation · GP · deps: T1.1
Create a Tauri 2 + Vite + Vue 3 + Quasar app in `app/`. Install the plugins `fs dialog opener os updater process notification clipboard-manager`. Window `decorations:false`, plus a splash window. The capabilities let the fs plugin read and write folders the user picks. Add Vitest (`npm test`).
**Accept:** `npm --prefix app run build && cargo check --manifest-path app/src-tauri/Cargo.toml && npm --prefix app test -- --run`

**T3.2 Port UI**: implementation · VUE · deps: T3.1
Copy the UI from `old/app/src/app` (pages, components, store, i18n, css, public assets) and the frontend parts of `old/app/src/builtin/*`. Keep Vue/Quasar code unchanged. Every call to `window.ipc`, `window.mapcraft`, `window.env` or preload APIs goes through **one** temporary file, `app/src/bridge.ts`, which throws `not ported: <name>`. Produce the list of bridge functions in the report.
**Accept:** `npm --prefix app run build` passes.

**T3.3 Env + window + system dialogs**: implementation · GP · deps: T3.2
Replace `process.env.*` with one `env` object built from Tauri's `path` API at startup (see `old/app/src/electron/api/generateEnv.ts`). Implement in `bridge.ts`, using the plugins: window controls, the open file/folder dialogs, opener, notification, clipboard, and the crash dialog.
**Accept:** build passes and `! grep -rE "ipcRenderer|contextBridge|require\('electron'\)" app/src`.

**T3.4 Map list + open**: implementation · TS · deps: T3.3
A pure function in `app/src/core/maps.ts` turns a directory listing into the map list (from `old/app/src/electron/preload/mapSelection.ts`). A thin wiring layer uses plugin-fs. Write a Vitest test for the pure function.
**Accept:** `npm --prefix app test -- --run` passes and the build passes.

---

## Phase 4: Engine   (scope: `app/src/core/` + `scripts/` + `app/src-tauri/resources/`)

**T4.1 Map file**: implementation · TS · deps: T3.1
`app/src/core/mapFile.ts`: `mapcraft.yaml` via the `yaml` library (YAML 1.2), a `valibot` schema with `version: 1`, and atomic save (`.tmp` then rename). On a broken file it throws a readable error with the line number. The schema covers info, cutscenes (+ points), triggers, music. See PLAN Phase 5.
**Accept:** Vitest: the round trip returns an equal object, a broken YAML gives an error with the line number, and an unknown `version` is rejected.

**T4.2 Jar reader**: implementation · TS · deps: T3.1
`app/src/core/jar.ts` with `fflate`: read `version.json` (`pack_version.*`) and read single entries on demand (textures, models, lang). Never extract the whole jar. The test builds a small zip fixture in memory.
**Accept:** Vitest passes.

**T4.3 Embedded packs**: implementation · TS · deps: T2.4, T4.2
`scripts/build-packs.ts` zips `datapack/` and `resource-pack/` into `app/src-tauri/resources/`, and the build runs it. `app/src/core/packs.ts` installs both packs into a map with the version's formats. Port the needed logic from `old/api/src/backend/engine/{datapack,resourcepack,base}.ts` **without** the download and version-check code. Do not carry over the plural-`functions` bug. Do not carry over the `supported_formats` bug.
**Accept:** Vitest on the pure parts, plus `node scripts/build-packs.ts` producing both zips.

**T4.4 Map export (streaming)**: implementation · TS · deps: T4.2
Export `map.zip` with fflate's streaming `Zip` and chunked reads; never hold the whole map in memory. Add a test that zips a generated 50 MB tree and checks the entries.
**Accept:** Vitest passes. Add the "500 MB manual export" check to *User TODOs*.

**T4.5 Sample-map boot test**: implementation · BE · scope: `tests/sample-map/ scripts/` · deps: T4.1, T4.3
A fixture `tests/sample-map/mapcraft.yaml` (1 trigger, 1 cutscene, 1 music, 1 recipe, 1 advancement). The script `scripts/gen-sample.ts` runs the core generators into `.cache/sample/`, then `bash scripts/boot-test.sh datapack .cache/sample/datapack`. Editors fill in their generator later; until then the script skips missing ones.
**Accept:** `node scripts/gen-sample.ts && bash scripts/boot-test.sh datapack .cache/sample/datapack` exits 0.

---

## Phase 5: Editors   (each: generator = pure function `(map) → {path: content}` + Vitest snapshot + sample-map boot)
Scope per task: `app/src/builtin/<editor>/`, `app/src/core/gen/<editor>.ts`, `tests/sample-map/`.
Every task's acceptance: `npm --prefix app test -- --run && npm --prefix app run build && node scripts/gen-sample.ts && bash scripts/boot-test.sh datapack .cache/sample/datapack`

**T5.1 Trigger**: implementation · TS · deps: T4.5. Port from `old/app/src/builtin/trigger/backend.ts`. Use `function/` only. Data comes from `mapcraft.yaml`.
**T5.2 Music**: implementation · TS · deps: T4.5. Port `music/backend.ts`. Use `music-metadata` `parseBuffer`. Write `sounds.json` and the playsound functions.
**T5.3 Cutscene**: implementation · TS · deps: T4.5. Port `cutscene/backend.ts` + `functions/*`. SNBT names and the verified `spectate` syntax. Points go in `mapcraft.yaml`.
**T5.4 Recipe**: implementation · TS · deps: T4.5, T2.0. Reader + writer using the verified 26.3 recipe format. The type list comes from `registries.json`.
**T5.5 Utility**: implementation · VUE · deps: T4.2, T1.3. Block/item/entity lists from `registries.json`. Textures come from the jar reader (1.21.4 `items/` model definitions → texture path).
**T5.6a Advancement core**: implementation · TS · deps: T4.5, T2.0. Generator, item predicates → components, the trigger list from registries. It must pass 26.2 strict predicates (no unknown fields). Convert **3** criteria `.vue` files as the reference, and write the conversion rule in the report.
**T5.6b–e Advancement criteria fan-out**: mechanical · VUE · deps: T5.6a. The remaining criteria `.vue` files in 4 disjoint batches, with at most 3 workers at once. Each batch gets the T5.6a rule and the 3 reference files pasted. Scope: only that batch's files.
**T5.7 Log command bridge**: implementation · TS · deps: T3.3. Port `old/app/src/electron/api/shell/index.ts`. Watch `latest.log` (plugin-fs `watch`, or a `stat` poll). The command parser is a pure function, with a test.
**T5.8 Remove bridge**: implementation · GP · deps: T5.1–T5.7. Every function in `app/src/bridge.ts` is now implemented or deleted. Delete the file.
**Accept (T5.8):** `! test -f app/src/bridge.ts`, plus the Phase 5 acceptance.

---

## Phase 6: Release (local part only)

**T6.1 Release workflow + updater config**: implementation · BE · scope: `.github/workflows/release.yml app/src-tauri/tauri.conf.json` · deps: T5.8
A `tauri-apps/tauri-action` matrix (ubuntu-22.04, windows-latest, macos-latest). Updater with endpoint `https://github.com/mapcraft-app/mapcraft/releases/latest/download/latest.json`, `createUpdaterArtifacts: true`, and the pubkey **placeholder** `REPLACE_WITH_PUBLIC_KEY`. No keys generated.
**Accept:** `npm --prefix app run tauri build` produces a Windows installer. Add to *User TODOs*: generate the key, set GitHub secrets, replace the pubkey, push the tag, back up the key offline.

---

## Phase 7: Site (local part only)

**T7.1 Astro + Starlight site**: implementation · GP · scope: `site/` · deps: none (may run in parallel from the start)
Create Astro + Starlight in `site/`, with en/fr i18n, Pagefind search (built in), and an mcfunction TextMate grammar for Shiki if one loads (otherwise plain text, noted). The download page is a Vue island (`@astrojs/vue`) that calls the GitHub releases API in the browser. Port the text content from `old/docker/mapcraft-front`. If the docs content is not there, create the section skeleton and note it. No Quasar.
**Accept:** `npm --prefix site run build` passes. Add to *User TODOs*: deploy, the last v1 update/static JSON at `api.mapcraft.app/software/update`, server shutdown.
