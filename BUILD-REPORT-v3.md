# Mapcraft v3 build report

## Delivered

- Split the runtime and editor datapacks and updated the Minecraft 26.3 toolbox, including interaction-based cursor clicks, selection overlays, queued fills, rotated copy/paste and bounded in-game undo.
- Added generated trigger and cutscene overlays, log-based reload tracking and in-game label interactions.
- Added the UI kit, navigation shell, command palette, app undo/redo, station-based recipe editor and companion view. Migrated the app away from Quasar.
- Documented the manual checks in `TESTING.md`. All backlog tasks are recorded as done in `.cache/build/state-v3.md`.

## Automated checks

- `pnpm install --frozen-lockfile`: passed.
- `pnpm test`: 119 tests passed; `pnpm lint` and the app build passed.
- `cargo check --manifest-path app/src-tauri/Cargo.toml`: passed.
- Minecraft 26.3: runtime datapack boot passed; editor plus functional suite passed with 37 `PASS:` lines; runtime cleanup test passed; generated sample with runtime and editor packs booted.
- `node scripts/build-packs.ts`: generated all three embedded archives.
- No `quasar`, `<q-` or `$q.` references remain in app source, app manifest or Vite configuration. The `old/` timestamp check reported no newer paths; this check cannot detect deletions.

The desktop UI, in-game interaction and gallery appearance have not been manually verified in this run. The server tests do not replace those checks. Node reports a non-fatal module-type warning for the build scripts.

## Decisions and known limits

- The user approved one-time recovery of uncommitted work for T7.5 and T7.7. Pre-existing skill configuration changes were preserved.
- Undo history is limited to 50 snapshots; writes and restores are serialized. Existing writer behavior can leave generated files partially updated if an I/O error occurs after the YAML write.
- The companion keeps the originating editor mounted. Commands for a different editor may appear in its list without being applied; switch to the relevant editor before capturing.
- The cursor's interaction entity can intercept overlay-label clicks while the cursor is equipped. Put it away to click a label.
- Trigger re-capture creates a new trigger. In-game undo has size and operation limits recorded in the build state.
- Sass remains for titlebar and window layout. The migration guide was removed after the conversion; reusable searchable and tag-entry controls remain in the kit.
- The palette's recipe creation action opens station selection. Other `New <editor>` actions were previously recorded as only opening the editor.

## Durable facts for the development skill

- The runtime pack is `datapack/` (`mapcraft:`); the editor pack is `datapack-editor/` (`mapcraft_editor:`). Generated editor overlays use `mapcraft_editor_data:`.
- Functional boot checks must wait for scheduled work: `BOOT_WAIT='TESTS:DONE' bash scripts/boot-test.sh datapack datapack-editor tests/boot/mapcraft-tests`; the accepted baseline is 37 `PASS:` lines. Runtime cleanup uses `BOOT_WAIT='RUNTIME:DONE'`.
- App controls are exported by `app/src/ui/`; no Quasar dependency remains. The app follows the OS theme. Refer to `TESTING.md` for manual verification.
- The companion, palette and editor undo depend on the shell/log bridge and the active map; see the build state for detailed contracts and limitations.

## User TODOs

- Run the desktop and in-game checks in `TESTING.md`, including the UI gallery, both themes, companion captures and overlay interactions. Check macOS/Linux behavior where available.
- Push branch `v3` when ready. Configure release or updater secrets and signing keys outside this workflow; do not commit them.
- Update the site references to the `mapcraft_editor:` targeted-block and cursor functions, and deploy the site when ready.
- Perform any remaining release checks, including a large export, platform-specific audio, the last v1 update and server shutdown as appropriate.

## Phase C: cutscene follow-ups (2026-12-05)

Backlog and decisions: `docs/design/cutscene-followups-plan.md`.

Delivered:
- **C1 Undo/redo** in the sequencer (`5859eb2`): Ctrl+Z, Ctrl+Shift+Z or Ctrl+Y, and toolbar buttons. It reuses the global map history.
- **C2 `play_from {id,t}`** in the runtime (`cc0ab1b`): it starts at tick t on its own camera. Actors are caught up, and the one-shot events before t are skipped.
- **C5 Dialogue track** (`d5c3ff5`) and **C6 Audio track** (`b4987a7`): optional `dialogue` and `sounds` fields. Edited like events.
- **C3 In-game point dialog** (`1c5d375`): right-click a camera point to delete it, move it to me, teleport to it, or preview from it. The app refuses stale edits.
- **C4 App → game request** (`f5e79b2`): Play in game and Play from the playhead write a one-shot request. The game runs it once, on the next reload.
- **C7 Animation track**: a design proposal only (`7d34d07`, `docs/design/cutscene-animation-design.md`).
- User fix `325f8d8`: the scoreboard is now named `MC_Sync`. Convention: `MC_<Name>`.

Checks:
- 187 unit tests and lint pass.
- FUNC: 85 PASS, 0 FAIL. SAMPLE, OVERLAY and RUNTIME boot OK.
- The app build passes.

Not built:
- the animation track, which waits for the user's choice of first slice in the C7 doc §6 and §8;
- a true push from the app to the game: in singleplayer only OS key injection could do it, and that is the user's decision;
- dialog points for actor keys.

User TODOs: the in-game checks listed in `.cache/build/state-v3.md`:
- undo;
- `play_from` and the reload request;
- the point dialog;
- dialogue and sounds;
- the smooth-camera probe (`probe:display*`).
