# Prompt: cutscene animation track (states, face, rigs)

Paste everything below the line into a new conversation, at the root of `j:\mapcraft`, branch `v3`, base `00fb2c4`.
It works with the `mapcraft-dev` skill (`/mapcraft-dev` + this text) or on its own.

---

## Who you are working for

The user wrote Mapcraft alone and knows it deeply.
- Speak to them **in French**, at an expert level, briefly.
- Code, comments, commits and docs are in English.
- Repo `j:\mapcraft`, Windows + Git Bash, no `python` (use node), Node ≥ 26 runs `.ts` files directly.

Read first, in this order:
1. **`docs/design/cutscene-animation-design.md`**: **the design you implement**. Sections 1–6. §0 says what exists.
2. `.agents/skills/mapcraft-dev/project.md` (contracts, conventions, gotchas) and `docs/prompts/datapack.md` (in-game side
   rules and the verified 26.3 facts).
3. `docs/design/cutscene-followups-plan.md` (decisions C-D1 to C-D6) and `BUILD-REPORT-v3.md`, *Phase C*.

## Decisions the user has made (don't reopen them)

1. **The whole plan, in phases, in this order:**
   - **A, states**: the first slice in §6;
   - **B, face**: blink and lips, on an `item_display` actor, then on rig parts;
   - **C, rigs**.
   Each phase is finished, checked and committed before the next one starts.
2. **States are free SNBT.** No per-entity field list in the UI. The docs give tested examples instead.
3. **Lips:** a dialogue line names its speaker with a new optional **`actor`** field, the actor's id. It doesn't go by name.
   - `speaker` (display text) stays as it is.
   - A line with `actor` drives that actor's mouth for its `duration`.
4. **Rigs: probe option B (parts riding an invisible root) first**, before writing any rig code. See "Phase C".
5. **Rig definitions:** a table form in the app only. **No Blockbench `.bbmodel` import** in this job.

## Phase A: actor states (§6)

Use the task split in §6 (A1 to A5) as written.
- Schema: `actors[].states: [{t, data}]`, optional.
- Validation:
  - `data` is `{…}`;
  - `data` must not contain `Tags`, `Pos`, `Rotation` or `UUID`;
  - a file without `states` parses unchanged.
- Generator:
  - the line in `tick/<t>` is the one §6 gives, written **after** the spawn line of the same tick;
  - the frame gets `e:1b`;
  - a state outside the actor's window is dropped with a comment line;
  - `play_from` (`cc0ab1b`) must apply the **last state at or before t** of every actor present at t, so that a
    preview from the middle shows the right pose. Add a boot case for that.
- UI:
  - a "States" sub-row under each actor in `Timeline.vue`;
  - a `StateForm.vue` with the time and an SNBT textarea (`McInput` with `rows` and `mono`);
  - undo/redo already works through the map history (C-D1).
- Boot cases:
  - an armor stand actor of cutscene 77 has its `Pose` after the state tick;
  - `play_from` past a state applies it.

## Phase B: face (§3)

Data (§4): `actors[].face`, with:
- `keys: [{t, part?, model}]`;
- `blink` (seconds, 0 = off);
- `eyes: {part?, open, closed}`;
- `lips: {part?, closed, open, wide}`.

`part` is omitted on a plain `item_display` actor. It is required on a rig actor, and is validated against the rig in
phase C.

Generator:
- `item_model` swaps as `data merge` lines in `tick/<t>`;
- auto blink with a **fixed, deterministic** jitter, so snapshots stay stable: 3 ticks closed;
- lips from the dialogue lines whose `actor` is this actor. The vowel / consonant / space walk is described in §3.2, with
  at least 2 ticks per shape;
- a face key always wins over a derived shape in the same tick.

The dialogue schema change: add an optional `actor` (id), checked against the cutscene's actors, to
`app/src/core/mapFile.ts`, with a test.

UI:
- a "Face" sub-row under the actor;
- a form for blink, eyes and lips;
- a "speaking actor" picker in `DialogueForm.vue`.

Tests:
- unit tests for the lip walk (French and English text give the same shape count for the same letters);
- blink positions;
- key priority.

Assets: none shipped. The docs explain the expected models (`closed`, `open`, `wide`, `eyes`, `eyes_closed`) and the
`minecraft:item_model` component.

## Phase C: rigs (§2)

1. **Probe first: option B.** A throwaway pack in `.cache/probe/rig-b/`, following the probe method of
   `docs/prompts/datapack.md`. It spawns an invisible `item_display` root with `teleport_duration:3` and 3
   `block_display` parts riding it, then moves the root along a line and turns it with `tp` every tick.
   - The server can prove only that the data is accepted and the passengers stay attached. Print it with `say PROBE:…`.
   - The look can only be seen in a client. **Stop there and ask the user** to run it and say whether:
     - the parts slide with the root or jump each tick;
     - they take the root's yaw.
   - Give them the exact `/function` commands.
2. **Then build option B or A**, following the user's answer:
   - B only if the parts slide **and** the yaw problem has a clean fix (yaw folded into each part's `transformation`);
   - A otherwise (§2.2: each part is an entity on the shared track, no runtime change).
3. Data (§4):
   - top-level `rigs[{id, name, parts[{id, parent?, block | item+model?, pivot, offset?, scale?}]}]`;
   - `actors[].rig`;
   - `actors[].bones[{t, part, rx, ry, rz, transition}]`;
   - the validation rules of §4: part ids, no parent loops, exactly one of `block` or `item`, `model` needs `item`,
     references exist.
4. Generator:
   - forward kinematics in the app;
   - pivot compensation (`item_display` rotates around its centre, `block_display` around its corner);
   - sampled interpolation every `step` ticks (default 4) with `interpolation_duration` and `start_interpolation`;
   - only the moved parts get a line;
   - bone rotation order Z, X, Y.
   Unit tests on the FK maths: a child of a rotated parent ends where hand-computed numbers say.
5. UI:
   - a "Rigs" section in the cutscene list panel or a dialog, the user's call: present it in one line in your message;
   - a table of parts per rig;
   - a rig picker on the actor;
   - a "Bones" sub-row with per-part keys;
   - the 3D view (`WorldView.vue`) shows the rig at the playhead as boxes, if it is cheap. Otherwise list it as not done.
6. Sample: a **block-only** rig (no assets) in `tests/sample-map/mapcraft.yaml`, and a boot case: the parts exist after
   spawn and are removed at the end.

## Checks (`.agents/skills/mapcraft-dev/checks.md`)

| Check | Command | Passes when |
|---|---|---|
| Unit tests | `cd app && node run-vitest.mjs --run` | all pass |
| Types | `cd app && node node_modules/vue-tsc/bin/vue-tsc.js --noEmit -p tsconfig.json` | no error |
| FUNC | `BOOT_WAIT='TESTS:DONE' bash scripts/boot-test.sh datapack datapack-editor tests/boot/mapcraft-tests` | **85 PASS** baseline, then + the new cases, 0 FAIL |
| SAMPLE | `node scripts/gen-sample.ts && BOOT_RUN=sample BOOT_WAIT='OVERLAY:DONE' bash scripts/boot-test.sh datapack datapack-editor .cache/sample/datapack .cache/sample/editor-datapack tests/boot/overlay-tests` | boot OK |
| Isolation | `grep -rn mapcraft_editor datapack/` | empty |

For FUNC, count PASS with `grep -c 'PASS:' .cache/run/server.log`. A boot run with `BOOT_RUN=<name>` logs to
`.cache/run/<name>/server.log`.

- **The UI has no automated test.** Before accepting a UI task, look at it: a temporary harness (`app/zz-harness.html` +
  `app/src/zz-harness.ts` that mounts the components with sample data and the i18n), served by Vite on port 5199.
- Screenshot it with headless Edge (Chrome headless doesn't work on this machine):
  `"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --disable-gpu --user-data-dir=<scratch>\edg --window-size=1440,820 --virtual-time-budget=8000 --screenshot=<scratch>\s.png "http://localhost:5199/zz-harness.html"`.
- **Read the PNGs**, in the light and dark themes (add the `t-light` or `t-dark` class on `<html>`). Then delete the
  `zz-*` files and stop Vite.

## Rules

- **Generated actors and parts are runtime entities**: never tag them `mapcraft.editor`, or the editor guard kills them.
  The runtime (`datapack/`) never references `mapcraft_editor:`.
- `mapcraft.yaml` stays `version: 1`. Every new field is optional, and old files load unchanged.
- **UI:**
  - the house kit only (`@/app/ui`, `components/cutscene.css`, CSS tokens): no raw `<button>`/`<input>`, no hard-coded
    colours;
  - every string in both `lang/en-US.ts` and `lang/fr-FR.ts`, **saved as UTF-8**: a past commit broke `é`, `·` and `à`
    into `?`.
- **New in-game texts**: `translate` + `fallback`, and the key in all 4 lang files of `resource-pack/assets/mapcraft/lang/`.
- **Probes:** in `.cache/probe/<name>/` only. Unverified behaviour from §1 is never offered in the UI as if it worked.
- **Commits:**
  - one per task, with `git commit -m "type(area): summary" -- <paths>` (pathspec always);
  - lowercase imperative, ≤ 72 chars, areas `cutscene`, `gen`, `datapack`, `app`;
  - **no `Co-Authored-By` and no "Generated with"**.
- **Never:**
  - push or tag;
  - `git add -A`;
  - touch `old/`, `test_datapack/`, `.claude/`, `docs/prompts/`, `.agents/skills/mapcraft-build/` or `.gitignore`;
  - touch the deletion of `resource-pack/.vscode/settings.json`, which is the user's.
- Add the new durable facts (probe results) to `.agents/skills/mapcraft-dev/project.md`, one line each, at the end.

## Final message (in French, after each phase)

- the commits;
- the check results (FUNC count before and after);
- the decisions you took alone;
- what you couldn't check;
- **in-game TODOs**: §7 of the design, plus for phase B a talking `item_display` head on a dialogue line, and for phase C
  a block rig waving an arm.
