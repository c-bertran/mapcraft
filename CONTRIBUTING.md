# Contributing to Mapcraft

Thank you for helping. This page explains how to set up the project, how it is organized, and what a pull request
needs before it can be merged.

## Before you start

- **Bug:** open an issue with the bug report template. Say which Minecraft version you use, give your operating
  system, and list the steps to reproduce it.
- **Feature or large change:** open an issue or ask on [Discord](https://discord.gg/PMEFsW3ac9) first, so we can agree
  on the approach before you write the code.
- **Small fix** (typo, obvious bug): open a pull request directly.

## Setup

You need:

| Tool | Version | Used for |
|---|---|---|
| Node.js | ≥ 26 | The app, the site and the scripts. Node runs the `.ts` scripts directly. |
| pnpm | ≥ 12 | The workspace (`app`, `site`). |
| Rust | stable | The Tauri shell in `app/src-tauri`. |
| Java | 25 | Optional: only for the boot tests on a real Minecraft server. |
| Minecraft Java | 26.3 or 26.4 | Trying your change in the game. Start the version once with the launcher: the app reads block and item textures from its client jar. |

On Linux, Tauri also needs `libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf`. For other systems,
follow the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).

```bash
pnpm install
pnpm dev:app      # the desktop app
pnpm dev:site     # the documentation site
```

On Windows, use Git Bash for the shell scripts.

## Repository layout

| Path | What lives there |
|---|---|
| `app/src/core/` | Pure TypeScript, no Tauri imports: the `mapcraft.yaml` schema (`mapFile.ts`), export, world and jar reading. |
| `app/src/core/gen/` | One generator per editor. Each one turns `mapcraft.yaml` into datapack and resource-pack files, and has a snapshot test. |
| `app/src/core/flow/` | The flow node registry and compiler. `nodes/` holds one file per family of nodes. |
| `app/src/builtin/<editor>/` | The UI of each editor: `main.vue`, `components/`, `lang/`. |
| `app/src/ui/` | The UI kit (`Mc*` components on Reka UI, design tokens in `tokens.css`). Build screens from the kit. |
| `app/src/mapData.ts` | The only place that loads and saves a map, and the list of generators. |
| `app/src/shellWatch.ts`, `app/src/core/shell.ts` | The log bridge: they read `latest.log` and parse the commands the game prints. |
| `app/src-tauri/` | Tauri configuration and permissions. Almost no Rust. |
| `datapack/` | The runtime datapack (namespace `mapcraft`), shipped with published maps. |
| `datapack-editor/` | The editor datapack (namespace `mapcraft-editor`): in-game tools, overlays and dialogs. It is left out of exported maps. |
| `resource-pack/` | The default resource pack. |
| `scripts/` | Pack building, the boot test, and code generators (registries, brushes, advancement triggers, sample map). |
| `tests/` | Boot test packs and the sample map every generator runs on. |
| `site/` | The documentation site (Astro + Starlight, English and French). |

## How a map is built

1. An editor loads the map with `loadMapData`, changes its own section, then calls `saveMapData`.
2. `saveMapData` validates the data, runs every generator, saves `mapcraft.yaml`, then writes
   `datapacks/mapcraft-data/` and the map's resource pack.
3. The player runs `/reload` in the game. Lines that the game prints go back to the app through the log.

Keep these rules when you change that path:

- **Generators are pure.** `app/src/core/gen/<editor>.ts` exports `generate(map)` and returns files keyed by relative
  path. It never touches the disk. Core files use relative imports with the `.ts` extension and erasable TypeScript
  only (no `enum`, no parameter properties), so `node scripts/gen-sample.ts` can run them without a build step.
- **`mapcraft.yaml` is user input.** People edit it by hand. The schema rejects unknown keys, errors give the line
  number, and a broken file is never overwritten. Any schema change must be discussed in an issue first.
- **New editor output:** add the generator to `generators` in `app/src/mapData.ts` and to the list in
  `scripts/gen-sample.ts`. Two generators that write the same path make `gen-sample` fail.
- **Never copy vanilla assets** into a map or into the repository. Read them from the game's jar when needed.

## Conventions

- **Language:** code, comments, commits and docs are in English. Every user-facing string exists in both `en-US` and
  `fr-FR` (`app/src/i18n/`, `app/src/builtin/<editor>/lang/`, `site/src/content/docs/fr/`).
- **Style:** follow the file you are editing. Keep changes focused. A pull request that fixes a bug should not also
  reformat the files around it.
- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/) with the editor or area as the scope, for
  example `feat(cutscene): …`, `fix(zone): …`, `docs(site): …`, `test(boot): …`.
- **Datapack:**
  - `pack.mcmeta` uses `min_format` / `max_format` covering every supported version.
  - GUI buttons run `trigger MC_Gui set <n>` (no op needed), never an op `run_command`.
  - Scoreboards are named `MC_<Name>`.
  - Code must work on the oldest supported Minecraft version.
- **Generated files:** do not edit `app/src/core/data/registries/*.json`, the brush functions or the advancement
  trigger tables by hand. Change their script in `scripts/` and run it again.

## Tests

Run these before you open a pull request:

```bash
pnpm test      # unit and snapshot tests (Vitest)
pnpm lint      # type check
```

If you changed the datapack, the editor pack or a generator, also run the boot tests. They start a real Minecraft
server, download it on first use (into `.cache/`), and check that everything loads and behaves:

```bash
bash scripts/boot-test.sh datapack
BOOT_WAIT='TESTS:DONE' bash scripts/boot-test.sh datapack datapack-editor tests/boot/mapcraft-tests
node scripts/gen-sample.ts && bash scripts/boot-test.sh datapack datapack-editor .cache/sample/datapack .cache/sample/editor-datapack
```

Add `--version 26.3` to test the older version. The CI runs these on 26.3 and 26.4.

- **Snapshots:** if a generator's output is meant to change, update its snapshot and explain why in the pull request.
  Otherwise a changed `.snap` file is a bug.
- **In-game behavior:** put functional checks in `tests/boot/mapcraft-tests`. They print `PASS:<name>` or
  `FAIL:<name>`.
- **UI and in-game interactions:** these cannot be automated. Check them by hand with the matching section of
  [TESTING.md](TESTING.md), and say in the pull request what you checked.

## Pull requests

1. Fork the repository and create a branch from `main`.
2. Make your change, with tests and both languages as described above.
3. Open the pull request and fill in the template. Link the issue (`Fixes #123`).
4. The CI must pass: unit tests, type check, app build, `cargo check`, site build, and boot tests on both Minecraft
   versions.

Releases are made by the maintainer: a `X.Y.Z` tag on `main` builds and publishes the installers.

## Adding a Minecraft version

A new version touches several files:

- `scripts/boot-test.sh` and `scripts/gen-registries.sh`;
- the generated registry in `app/src/core/data/registries/`;
- `app/src/core/versions.ts`;
- `max_format` in the three `pack.mcmeta` files;
- the brush generator (`node scripts/gen-brush.ts`);
- the advancement trigger tables (`scripts/gen-adv-triggers.ts`);
- the latest-version strings in the tests;
- `TESTING.md`.

Open an issue before you start, so the work isn't done twice.

## License

By contributing, you agree that your contribution is licensed under the
[GNU General Public License v3.0](LICENSE), like the rest of the project.
