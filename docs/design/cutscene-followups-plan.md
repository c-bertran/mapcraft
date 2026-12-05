# Cutscene follow-ups: backlog (phase C, branch `v3`)

This backlog follows `cutscene-sequencer-plan.md` §10 (*Out of scope here*) and the user's list of 2026-12-05.
The advisor runs it with the `mapcraft-build` skill. Task state is kept in `.cache/build/state-v3.md`.

## Decisions (the advisor took them, unattended)

- **C-D1 Undo/redo** reuses `app/src/history.ts`. Every map save is already one undo step. The cutscene editor wires the keys
  (Ctrl+Z, Ctrl+Shift+Z / Ctrl+Y), two toolbar buttons, and `onRestore` so it reloads its copy. There is no second history.
- **C-D2 Play from a time.** The runtime gets `mapcraft:cutscene/play_from {id, t}`, where `t` is in ticks. It starts the
  same instance as `play`, with the camera and actors at frame `t`. Actors whose presence ended before `t` are not spawned.
  One-shot events before `t` are skipped. Span events running at `t` start at once. `play {id}` stays `play_from` with t = 0.
- **C-D3 In-game key editing** follows the trigger label dialog (T5.3). A right click on a cutscene overlay point opens a
  dialog with four actions:
  - delete this point;
  - move it to my position;
  - teleport me to it;
  - preview from it, which calls `play_from` at the key's tick.

  The edits go through the log bridge (`/mapcraft cutscene <player> <verb> …`) and the `sync/sent` reload loop, as the
  existing `add-point` does.
- **C-D4 App → game link.** A singleplayer game exposes no channel the app can push to: no RCON, and the management
  protocol is for dedicated servers only. So **Play in game** and **Preview from the playhead** do three things:
  1. They write a one-shot request into the generated editor data pack.
  2. On its next load, the pack runs the request for the player who reloads: `play_from` with the cutscene and the tick.
  3. The command is still copied, as a fallback.

  The in-game home menu already has a **Reload** button. Key injection into the game window (OS-level) is not built: it is
  a user decision, listed under *User TODOs*.
- **C-D5 Tracks** are additive, optional fields in `mapcraft.yaml` (still `version: 1`), next to `events`. Old files load
  unchanged.
  - **Dialogue**: `{t, speaker?, text, duration, display: subtitle | title | chat}`. A subtitle uses the action bar,
    repeated for `duration`.
  - **Audio**: `{t, sound, source, volume, pitch, at: camera | <actor id>}`, generated with `playsound`.
  - **Animation** (rigs, lips, eyes) needs a rig system the project does not have. C7 is a design spike that writes a
    proposal. Its implementation waits for the user's choice.
- **C-D6 Smooth camera.** No code. The runtime camera is already an `item_display` with `teleport_duration:3` (see
  `built_in/cutscene/new.mcfunction`). The probe pack `probe-cam` is in the test world. Whether the view follows the
  interpolation can only be seen in a client: it is a *User TODO*.

## Tasks

Shorthands: **TEST**, **LINT**, **FUNC**, **SAMPLE**, **OVERLAY** as in `.claude/skills/mapcraft-build/tasks-v3.md`.
FUNC baseline: **80 PASS** (2026-12-05).

| ID | Title | Model · agent | Scope | Deps | Accept |
|---|---|---|---|---|---|
| C1 | Undo/redo in the cutscene editor | sonnet · GP | `app/src/builtin/cutscene/**`, `app/src/history.ts` (only if a redo export is missing), the editor doc pages | — | TEST + LINT |
| C2 | Runtime `play_from {id,t}` | sonnet · GP | `datapack/data/mapcraft/function/cutscene/**`, `datapack/data/mapcraft/function/built_in/cutscene/**`, `tests/boot/mapcraft-tests/**`, the editor doc pages (*runtime API* part) | — | FUNC ≥ 81, no FAIL |
| C7 | Animation track design spike | opus · GP | `docs/design/cutscene-animation-design.md` (new) | — | the doc exists, with feasibility per part (rig, eyes, lips), a data model and task split |
| C3 | In-game point dialog | sonnet · GP | `datapack-editor/**`, `resource-pack/assets/mapcraft/lang/**`, `app/src/core/gen/cutscene.ts` (+ test, snapshots), `app/src/builtin/cutscene/**`, `tests/boot/overlay-tests/**`, `tests/boot/mapcraft-tests/**`, the editor doc pages | C1, C2 | TEST + LINT + FUNC + SAMPLE + OVERLAY |
| C4 | App → game request on load | sonnet · GP | `app/src/mapData.ts`, `app/src/core/gen/cutscene.ts` (+ test, snapshots), `app/src/builtin/cutscene/**`, `datapack-editor/**`, `tests/boot/**`, the editor doc pages | C3 | TEST + LINT + FUNC + SAMPLE |
| C5 | Dialogue track | sonnet · GP | `app/src/core/mapFile.ts` (+ test), `app/src/core/gen/cutscene.ts` (+ test, snapshots), `app/src/builtin/cutscene/**`, `tests/sample-map/mapcraft.yaml`, the editor doc pages | C4 | TEST + LINT + SAMPLE |
| C6 | Audio track | sonnet · GP | same as C5 | C5 | TEST + LINT + SAMPLE |

Parallel groups: C1 ∥ C2 ∥ C7, then C3 → C4 → C5 → C6 in sequence, because they share the cutscene UI files.

The editor doc pages are `site/src/content/docs/editors/cutscene.md` and `site/src/content/docs/fr/editors/cutscene.md`.
Every user-facing string goes in both `en-US` and `fr-FR`.
