# Playbooks

How to cut each kind of job into tasks. Models and scopes are defaults; a smaller job merges tasks.
"You" means the manager. Each task's accept commands come from `checks.md`.

---

## Bug fix (a request, or `bugs` from the Bugs table in `TESTING.md`)

1. **Locate** it yourself (Grep), or with one haiku `Explore` agent when the symptom names no code.
2. **Reproduce it at the lowest layer that can show it:**
   - generator, `mapcraft.yaml`, export or jar code → a Vitest case next to the code;
   - log bridge → a `core/shell.test.ts` or `builtin/<editor>/shell.test.ts` case built from the real `[CHAT]` line;
   - datapack → a functional case in `tests/boot/mapcraft-tests` that prints `FAIL:<name>` today;
   - UI only → no test. Name the manual reproduction step for *User TODOs*.
3. **Tasks:**
   - The cause is clear: **one task** (sonnet). The worker writes the test, reports its red output, then fixes it.
   - The cause is unclear: **T1** writes the failing test (sonnet), and you run it and confirm it is red for the stated reason. Then **T2** fixes it (sonnet, dep T1).
4. Commit the test **together with** its fix, never alone (a red commit breaks bisect): `fix(<area>): <symptom, not the mechanism>`.
5. With `bugs`, make one task per row, and merge the rows that touch the same scope. In the summary, give the row number → commit hash.
   Don't edit `TESTING.md`; the user clears the rows.

## Feature in an existing editor

1. **T1 core** (sonnet). Scope: `app/src/core/mapFile.ts`, `app/src/core/gen/<editor>.ts` + its test and `__snapshots__/`, and `tests/sample-map/mapcraft.yaml`.
   - A new field in `mapcraft.yaml` is `v.optional(x, <default>)`, so maps saved before still load.
     Never rename or remove a field: that needs `version: 2` plus a migration, and that is the intake question.
   - Update the generator and its snapshot, and add a sample-map case that uses the new field.
   - Accept: test + sample.
2. **T2 UI** (sonnet, dep T1). Scope: `app/src/builtin/<editor>/`. Strings go in both `lang/en-US.ts` and `lang/fr-FR.ts`. Accept: lint.
3. **Integration** (you): `mapData.ts`, `front.ts`, `routes.ts`, only if needed.
4. *User TODOs*: the `TESTING.md` step 5 row for that editor, plus what is new to check.

## New editor

1. **T1 core** (sonnet): the `mapcraft.yaml` section (optional, default `[]`), `core/gen/<name>.ts` following the generator contract, a snapshot test, and a sample-map section.
2. **T2 UI** (sonnet, may run in parallel with T1 once the schema shape is in its prompt): `app/src/builtin/<name>/`, copying the structure of the closest editor (trigger is the smallest): `main.vue`, `components/`, `lang/{en-US,fr-FR,index}.ts`, `package.json`.
3. **T3 integration** (you, deps T1 T2):
   - `front.ts` (`addBuiltin`), `routes.ts`;
   - `mapData.ts` (`generators` entry and owned folder, `userFile` if users hand-edit some outputs);
   - `scripts/gen-sample.ts` (the editor list);
   - a `shell.ts` registration if it has in-game `/mapcraft` commands.
4. If it needs in-game menus or commands, add a datapack task (see *Datapack*).

## Datapack

1. **Test first** (sonnet): a functional case in `tests/boot/mapcraft-tests`.
   The pattern: its `load` runs Mapcraft functions near a marker, checks the world with `execute if block` / `if blocks` / `if entity`, and prints `PASS:<name>` or `FAIL:<name>`.
2. **Change** (sonnet):
   - Generated code changes through its generator (`scripts/gen-brush.ts`), never by hand.
   - GUI buttons go through `trigger MC_Gui set N`.
   - SNBT text, and the 26.3 names from `project.md`.
3. Accept: func, with the PASS count up by the new cases.
4. A change to what a function is called, or to its arguments, also runs sample: the generated map functions call into `mapcraft:`.
5. A `tellraw` the app reads (log bridge) keeps its `translate` fallback, and its parser test is updated with the new line.
6. *User TODOs*: the in-game check (`TESTING.md` step 4 or 5).

## Minecraft version bump (`bump <version>`): add a supported version

1. **Baseline** (you):
   - `bash scripts/boot-test.sh datapack tests/boot/mapcraft-tests --version <v>`, which downloads and caches the jar;
   - `MC_VERSION=<v> node scripts/gen-sample.ts && bash scripts/boot-test.sh datapack .cache/sample/datapack --version <v>` (after step 3: `versions.ts` must know `<v>`).
   - Write every error line to the job file under *Plan*. Red is expected: it is the to-do list.
2. **Research** (sonnet, `general-purpose`, read-only, no scope). Read minecraft.wiki `Java_Edition_<v>` (and its snapshots) and misode.github.io/changelog. Report, with source URLs:
   - the pack formats;
   - renamed or removed ids;
   - command syntax changes;
   - text and component changes;
   - recipe, advancement and predicate format changes;
   - game rule changes;
   - anything that touches a file in `project.md` → *Minecraft facts*.
   You turn the answers into job *Facts*.
3. **Formats and registries** (you, mechanical):
   - Run `bash scripts/gen-registries.sh --version <v>`: it writes `app/src/core/data/registries/<v>.json` with the formats of the jar.
   - Update every line under *Version-bump touch points* in `project.md`. The older versions stay supported: the packs must keep loading on them (func with `--version <old>` too).
   - Commit `chore: target minecraft <v>`.
4. **Datapack green** (sonnet): loop on func until it passes, fixing formats only and keeping behavior.
   Split it by error area into parallel tasks when there are many (disjoint folders, distinct `BOOT_RUN`).
5. **Generators green** (sonnet, one task per editor that fails sample): fix the output, update snapshots, and record the intent in the job file.
6. **UI lists** (haiku/sonnet): anything that hard-codes ids the registries now provide or rename (trigger types, recipe types, criteria panels).
7. At *Finish*:
   - Add the new version's facts to *Minecraft facts* in `project.md`; drop a version's facts only when that version is dropped.
   - *User TODOs*: the full `TESTING.md` pass with the new client, then a release.

## UI-only change

- One sonnet task. Scope: the component or editor folder, plus the i18n files it needs. Accept: lint, then build at Finish.
- Logic beyond simple wiring goes into a `.ts` file with a Vitest test. The `.vue` file only calls it.
- *User TODOs*: "`pnpm dev:app` → <where> → <what to check>".

## Desktop (Tauri)

- A new plugin touches four places, all in **one** task (sonnet):
  1. the npm package `@tauri-apps/plugin-<x>` (you install it first);
  2. the crate in `app/src-tauri/Cargo.toml`;
  3. its registration in `src/lib.rs`;
  4. its permissions in `capabilities/default.json`.
- Keep the fs scope as narrow as the feature allows. A wider scope is a decision to log.
- Accept: cargo + build. *User TODOs*: check it on Windows and Linux with `pnpm dev:app`.
- Release config, the updater key and installers are user tasks. Prepare the config, never the key.

## Refactor or cleanup

- Behavior is preserved, so **snapshots must not change** and the func PASS count must stay the same. Any snapshot diff makes you reject the task.
- Delete before you add. Remove dead code and unused dependencies, and add no layers.
- Run the full checks for the touched paths before and after, and note both in the job file.

## Site and docs

- Docs live in `site/src/content/docs/` (English at the root, French under `fr/`). Change both languages together.
- The docs still describe v1 in places. When you touch a page, align it with v2's actual behavior from the code, not from the v1 text.
- Accept: site. Deploying is a user task.

## Fan-out (big repetitive work)

1. One **sonnet** worker converts 2–3 files as the **reference** and writes the rule in its report.
   Save that rule in a `CONVERSION.md` next to the files when it will be reused (as `builtin/advancement/CONVERSION.md` does).
2. You review the reference and commit it.
3. **haiku** workers convert the rest in parallel batches of ~15 files. Each batch's scope is its own file list.
   Paste the rule and the reference files into each prompt.
4. You do the integration (registries, indexes, shared files), then run the checks once over everything.
