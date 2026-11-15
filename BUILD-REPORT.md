# Mapcraft v2 local build report

Date: 2026-11-15. Branch: `v2-build`. Everything stayed on this machine: nothing was pushed, tagged, released or deployed.

## What was built

Every task in the backlog (T1.1 to T7.1) is done, except T6.1, which is configured but blocked at its acceptance step (see below).

- **Phase 1, tooling:** a boot test against a real 26.3 server (`scripts/boot-test.sh`), registry generation, and CI workflows (`boot.yml`).
- **Phase 2, datapack ported to 26.3:** SNBT text components, the new equipment and attribute layouts, snake_case game rules, `iron_chain`. Generated brush code went from about 17k to 3.9k `.mcfunction` lines. A functional test harness (`tests/boot/mapcraft-tests`) checks the result.
- **Phase 3, app shell:** Tauri + Vue 3.5 + Quasar 2 + Vite. A flat `env` module replaces the Electron preload. The temporary bridge has since been deleted, and strict implicit-any checking is back on.
- **Phase 4, core:** `mapcraft.yaml` schema (valibot), jar reader, pack installer, streamed world export, and the sample-map boot test.
- **Phase 5, editors:** trigger, music, cutscene, recipe (8 tabs), advancement (all criteria, plus `killed_by_arrow` and six new triggers), utility/game data and the log viewer. Each editor is a pure generator `(map) → files` with Vitest snapshots. T5.8 replaced the bridge with real Tauri map listing, opening and export flows, a local Minecraft username and an in-page updater dialog.
- **Phase 6, release config:** a draft-release matrix with `tauri-action` (ubuntu-22.04, windows-latest, macos-latest), `createUpdaterArtifacts: true`, the endpoint `https://github.com/mapcraft-app/mapcraft/releases/latest/download/latest.json` and the pubkey placeholder `REPLACE_WITH_PUBLIC_KEY`.
- **Phase 7, site:** Astro + Starlight with Pagefind search, en/fr, and a hand-written mcfunction grammar. The v1 docs were ported as they were.

## Final check (run 2026-11-15)

| Check | Result |
| --- | --- |
| `npm --prefix app test -- --run` | PASS: 67 tests, 22 files |
| `npm --prefix app run build` | PASS (strict TypeScript) |
| `cargo check --manifest-path app/src-tauri/Cargo.toml` | PASS |
| `bash scripts/boot-test.sh datapack tests/boot/mapcraft-tests` | PASS: boot OK on 26.3, 24 functional PASS, no failures |
| `node scripts/gen-sample.ts` + sample boot | PASS: cutscene, recipe and advancement generated, boot OK (utility skipped: it generates no pack files) |
| `npm --prefix site run build` | PASS: 33 pages. Warning: the sitemap needs the `site` option |
| Windows release binary (`mapcraft.exe`) | Builds, 7m56s |
| Windows installer | BLOCKED, see below |
| Native desktop UI smoke test | Not run: the desktop-automation helper was unavailable |
| `old/` integrity (`find old -newer old.stamp`) | Clean |

The boot tests prove the generated data loads on a 26.3 server. They do not prove that every criterion or editor interaction behaves correctly in game.

## Blocked

- **T6.1, Windows installer.** The config is committed (`9ab7b9a`) and matches the spec. Its acceptance step, `npm --prefix app run tauri build` producing an installer, cannot run here for two reasons:
  1. The Tauri bundler downloads NSIS/WiX from GitHub, which is outside the network uses this run was allowed.
  2. `createUpdaterArtifacts` needs `TAURI_SIGNING_PRIVATE_KEY`, and this run was not allowed to generate keys.

  Nothing depends on T6.1.

## Main decisions

- `DisabledSlots` was kept, because the wiki still documents it and the boot test passes with it.
- On Windows, a lowercase drive letter made Vitest load twice. `npm test` now goes through `run-vitest.mjs`, which switches to the canonical path first.
- A boot-test bug (`6117c9e`) meant the sample pack was never actually loaded, so earlier green sample results proved nothing. After the fix, every sample result was re-checked.
- The code editor is a Quasar textarea with atomic save; Ace was not added, so there is no syntax highlighting or completion. No dependency was added for it.
- Legacy `mapcraft.db` projects are rejected before anything is written. There is no v1 migration, and only Minecraft 26.3 is supported.
- Exports stream to a temporary sibling file, then rename it, so a failed export keeps the previous archive. Folder permissions outside the default scope may need to be re-selected after a restart.
- Recipe tag/array ingredients show only their first entry in the UI.
- T4.4: export keeps `datapacks/mapcraft*` as it is (v1 rebuilt a stripped copy). Please review.
- The detailed task log is in `.cache/build/state.md` (ignored by git).

## User TODOs

1. Review `v2-build`, then push it.
2. Run `tauri signer generate`. Back up the private key offline: if it is lost, installed copies can never update again.
3. Put the public key in `app/src-tauri/tauri.conf.json` in place of `REPLACE_WITH_PUBLIC_KEY`. Set the `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` GitHub secrets.
4. Build a Windows installer locally. This allows the NSIS/WiX download. Then push the `v2.0.0-beta.1` tag.
5. Phase 6 done-when: install beta.1 on Windows, macOS and Linux, then check that beta.2 updates it automatically. macOS is unsigned (ad-hoc), so follow the Gatekeeper procedure.
6. Manual UI checks with `npm --prefix app run tauri dev` on Windows and Linux: map list, open, each editor, export. Test textures with a real client jar.
7. Export a real 500 MB map and load the zip in Minecraft.
8. Check `.ogg` playback in the macOS web view (music editor).
9. Review the site docs, which still describe v1, set the `site` option in `astro.config`, then deploy the site.
10. Ship a last v1 update, or a static JSON at `api.mapcraft.app/software/update`, that points v1 users to v2. Then shut down `mapcraft-back`, Postgres and mail.
11. `.agents/` (an untracked copy of the build skill) was left untouched and uncommitted. Delete it or keep it, as you prefer.
