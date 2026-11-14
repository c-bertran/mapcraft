# Mapcraft v2: rewrite plan

Target: **Tauri 2** desktop app, **Minecraft Java 26.3** only (then 26.4), no external calls except the updater.
Rule for the whole rewrite: delete before you add. Every phase ends with a test that proves it works.

Estimated effort: **~50 working days** for one developer. The details are in each phase.

---

## Decisions (defaults chosen; change them here before starting)

| # | Decision | Default | Why |
|---|---|---|---|
| D1 | Plugin system + `mapcraft-api` npm package + CLI | **Drop** | The plugin loader is never imported (`app/src/api/plugins/index.ts`) and `backend.ts` is commented out. It never worked. |
| D2 | Supported Minecraft versions | **Latest release only**, bumped at each game drop (about 4 per year) | Every old version was a folder of hand-kept tables (23k lines). |
| D3 | Old maps (1.21.1 and below, `.db` files) | **No migration**. v1 stays downloadable for old maps. | 26.x breaks their generated datapacks anyway. A migration would need `plugin-sql` only for that. |
| D4 | User accounts, stats, mail | **Drop** | They are external calls, need a server and a database, and the editor never needed them. |
| D5 | macOS signing | **Unsigned**, with the Gatekeeper workaround documented | Notarization costs $99 per year. Windows unsigned only shows a SmartScreen warning. |
| D6 | Map storage | **One `mapcraft.yaml` per map** instead of SQLite | 3 tables, no joins, small data. YAML so map makers can read and edit their map data by hand (see Phase 5). |

---

## Phase 0: Security (already done)

The secrets committed in the old repos (GitHub token, `docker/mapcraft/secrets/`) were revoked in 2025.
Only rule: never copy those files into the new repo. Archive the old repos as private, read-only.

---

## Phase 1: Foundation (≈3 days)

**One new repo**, no workspaces:
```
mapcraft/
  app/                 Tauri 2 (Vue 3 + Quasar UI, kept)
    src/core/          generators + engine (ex-api/, plain TS, no Node imports)
    src/core/data/     registries.json for the target version (generated, see below)
    src-tauri/         config + capabilities, nearly no Rust
  datapack/            default datapack source
  resource-pack/       default resource pack source
  site/                static website (ex docker/mapcraft-front)
  .github/workflows/   ci.yml, boot.yml, release.yml
```

**The key test: boot a real server** (`boot.yml`). It was verified on 26.3 by a test run.
1. Java 25 (temurin) + `server.jar` from `piston-meta.mojang.com/mc/game/version_manifest_v2.json`.
2. Copy the datapack into `world/datapacks/`, set `eula=true`, flat world, `online-mode=false`, start, wait for `Done (`, stop.
3. **Fail if the log contains** `Failed to load datapacks`, `Registry loading errors`, `Failed to parse `, `Failed to load function`, `Error reading pack metadata`.
4. Do **not** rely on the exit code: it is 0 even on failure.
5. Allowlist `No key layers in MapLike[{}]`, which shows up on a clean world.

**Game data, generated, not hand-kept.** The client jar does NOT contain the block, item, entity and trigger registries; they are compiled into the code.
- A CI job runs `java -DbundlerMainClass=net.minecraft.data.Main -jar server.jar --server --reports` once per target version.
- It commits only what the editors need (`registries.json` subset).
- This replaces the 23k lines of `api/src/minecraft/*`.

The app reads pack formats from the player's jar: `version.json` → `pack_version.{data_major,data_minor,resource_major,resource_minor}`.

**Done when:** the current datapack runs through `boot.yml`. It **will fail**, and its error list is the to-do list for Phase 2.

---

## Phase 2: Default datapack → 26.3 (≈8–10 days)

Fix the breakages until `boot.yml` is green:
- `pack.mcmeta`: `"min_format":[121,0],"max_format":[121,0]`. The integer `pack_format` is now rejected.
- Text: SNBT, not JSON strings (`tellraw`, `CustomName`, `custom_name`). `clickEvent` → `click_event`.
- Attributes: drop the `generic.` prefix (`cursor/summon`, `copy/angle/summon`, `selection/angle/summon`, `cursor/create_cursor`).
- Armor stand camera: `ArmorItems`/`DisabledSlots` → `equipment`/`disabled_slots` (`cutscene/summon_camera`).
- Check the cursor-ID trick that stores the player ID in `attributes[0].base`.

- Bug: `minecraft/tags/function/load.json` has `"replace": true`, which drops the `load` functions of every lower-priority datapack in the map. Set it to `false`.
- `datapack/spyglass.json`: `gameVersion` → `26.3`, so the editor flags broken lines.

Then shrink (17k lines today; most of it is generated):
- `paintbrush/brush/*` (~10k lines, one `clone` per block): cube → **one `fill`** through a macro; sphere/diamond → one `fill` per row (generated).
- `player/get_block/slot7b|8b` (~1.7k lines) → **one macro function** (`$setblock ~ ~ ~ $(id)`) plus a small item→block map in storage. Delete `datapack/gen/slotGen.mjs`.
- Cursor ID: drop the `attributes[0].base` round trip; copy the score directly (`scoreboard players operation`).
- `instant_tp/r*` → `/rotate`.

Out of scope: rewriting the tellraw menus as `/dialog` screens. That's a UX change, so do it after v2 ships.

**Done when:** `boot.yml` is green on 26.3.

---

## Phase 3: Tauri shell (≈5 days)

- Scaffold Tauri 2 and move the Vue/Quasar UI over unchanged. Custom titlebar (`decorations:false`), splash window, main window. The update modal becomes an in-page dialog.
- Plugins: `fs`, `dialog`, `opener`, `os`, `updater`, `process`, `notification`, `clipboard-manager`.
- Capabilities: fs scope must cover the folders the user picks at runtime (`saves/`, `resourcepacks/`).
- Replace the `process.env.*` bag (14 keys, ~60 reads, `generateEnv.ts`) with one `env` object built at startup from Tauri's `path` API.
- **Generators are pure functions:** `(mapData) → { [path]: content }`. One writer puts files on disk. No fs adapter layer, and tests need no mocks.
- Delete all IPC: 21 channels, preload, `contextBridge`. The UI calls plugins directly.

**Done when:** the app opens, lists the maps in `saves/` and opens one, on Windows and Linux.

---

## Phase 4: Engine (≈6 days)

- **Jar reader** with `fflate`: read `version.json`, and read textures and models **on demand** for previews.
- **Never copy vanilla assets** into the map's resource pack. Delete `extractGameData.ts:94-144` and the `assets/objects` sound copy.
- **Embedded default packs:** `datapack.zip` and `resourcepack.zip` built in CI and shipped as Tauri resources. Delete the `api.mapcraft.app` download and version-check code in `datapack.ts` and `resourcepack.ts`.
- **Map export** (`map.zip`): use fflate's streaming `Zip` with chunked reads, never the whole map in memory. ⚠️ This is the main risk; test it with a 500 MB map early. If it fails, this is the one place for a Rust command.
- Hashes: `crypto.subtle.digest('SHA-256')`. Random IDs: `crypto.randomUUID()`.
- Do not carry over these bugs from v1:
  - `build()` deletes `functions/` (plural), so stripped folders ship anyway (`datapack.ts:112,118-125`).
  - The resource pack's `supported_formats` gets the **datapack** format (`extractGameData.ts:159`).
  - `isExistTable` returns `[idx]`/`-1` and is checked with `if (x)` (`sql.ts`).

**Done when:** a new map gets both default packs, and export produces a zip the game loads.

---

## Phase 5: Editors (≈12 days), easiest first

**Map file `mapcraft.yaml`** (built first, used by every editor). Three rules:
- **Read and write only with the `yaml` library** (YAML 1.2). Never build the file by hand, so values come back exactly as written.
- **Atomic save:** write `mapcraft.yaml.tmp`, then rename it. A crash mid-save can't corrupt the map.
- **Schema check at load** (`valibot`), plus a top-level `version: 1` for future migrations. The file is now hand-editable, so it's a trust boundary: show the user a clear error with the line number, never crash and never silently drop data.
- One Vitest test: a save → load round trip returns the same object, and a broken file gives a readable error.

For each editor: the generator is a pure function, gets a Vitest snapshot test, and a sample map passes `boot.yml`.

| Order | Editor | Work | Size |
|---|---|---|---|
| 1 | Trigger | Remove the `functions` fallback; data → `mapcraft.yaml` | S |
| 2 | Music | Remove the `functions` fallback; `music-metadata` → `parseBuffer`. ⚠️ Check `.ogg` playback in the macOS web view. | S |
| 3 | Cutscene | `CustomName` → SNBT; data + points → `mapcraft.yaml`; check `spectate` syntax | S |
| 4 | Recipe | 1.21.2 ingredient format (strings/tags), result `{id,count}`, `smithing` → `smithing_transform`/`smithing_trim`; reader + writer | M |
| 5 | Utility | Block/item/entity lists from `registries.json`; item textures via the 1.21.4 `items/` model definitions | M |
| 6 | Advancement | Item predicates → components; **26.2 rejects unknown fields**; trigger list from registries; ~55 criteria `.vue` | L |

Keep the in-game `latest.log` command bridge (`electron/api/shell/index.ts`); it is not a plugin feature. Port it with plugin-fs `watch` or a `stat` poll.

---

## Phase 6: Release (≈3 days)

- `tauri-apps/tauri-action` matrix: `ubuntu-22.04`, `windows-latest`, `macos-latest`.
- Updater:
  - `tauri signer generate`, store the private key and its password as GitHub secrets.
  - `bundle.createUpdaterArtifacts: true`; endpoint `https://github.com/<owner>/mapcraft/releases/latest/download/latest.json`.
- ⚠️ **Back up the updater private key offline.** Lose it, and every installed copy can never update again.

**Done when:** v2.0.0-beta.1 installs on all 3 OSes, and beta.2 auto-updates from beta.1.

---

## Phase 7: Site + server shutdown (≈4 days)

- `site/`: rewrite on **Astro + Starlight**, built as static pages → GitHub Pages or Cloudflare Pages.
  - Built-in search (Pagefind) replaces Orama. Built-in i18n (en/fr) replaces vue-i18n. Shiki highlighting replaces the hljs `mcfunction` grammar (check that an mcfunction TextMate grammar loads).
  - Vue only for interactive islands (`@astrojs/vue`), e.g. the download button that calls GitHub. No Quasar on the site.
- ⚠️ **Installed v1 apps call `api.mapcraft.app/software/update`** (`updateSystem.ts`). Before you turn the server off, ship a last v1 update, or a static JSON at that URL, that points v1 users to the v2 download.
- Then shut down `mapcraft-back`, Postgres and mail.

---

## On every Minecraft drop (about 4 per year)

1. Change the target version in `boot.yml` and in the registries job.
2. Run CI. The log errors are the to-do list.
3. Fix, regenerate `registries.json`, bump `min_format`/`max_format`, release.

---

## Not in v2 (on purpose)

Plugins/SDK/CLI · accounts and stats · Minecraft versions other than the latest · `/dialog` menus · migration of old maps · macOS notarization · mobile · Spyglass in CI (no CLI on npm).

## Still to verify (from memory, not confirmed)

1.21.2 recipe/ingredient format and the removal of `smithing` · 1.21.5 `click_event`, `equipment` and `disabled_slots` names · `generic.` attribute prefix removal · 26.x asset index id for sounds · `spectate` syntax in 26.x · tauri-action option names · Linux server stop via `kill -TERM`. The boot test catches the datapack items automatically.
