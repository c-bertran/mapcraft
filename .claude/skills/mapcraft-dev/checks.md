# Checks by changed path

The manager picks each task's **accept** commands from here. At *Finish*, it runs the **full** column for
the union of the paths the job changed. Always run from the repo root, and pipe through `2>&1 | tail -40`.

## Commands

| Name | Command | Time | Passes when |
|---|---|---|---|
| test | `pnpm test` | ~4 s | exit 0 |
| test-one | `pnpm --filter @mapcraft/app test --run <path from app/>` | ~2 s | exit 0 (for iterating; never the only accept check) |
| lint | `pnpm lint` (vue-tsc, no emit) | ~8 s | exit 0 |
| build | `pnpm --filter @mapcraft/app build` (build-packs + vue-tsc + vite) | ~22 s | exit 0. **One at a time.** It already includes lint. |
| cargo | `cargo check --manifest-path app/src-tauri/Cargo.toml` | ~6 s warm | exit 0 |
| sample | `node scripts/gen-sample.ts && bash scripts/boot-test.sh datapack .cache/sample/datapack` | ~90 s | prints `ok:` per editor, ends with `boot OK` |
| func | `bash scripts/boot-test.sh datapack tests/boot/mapcraft-tests` | ~90 s | ends with `boot OK`, and `grep -c 'PASS:' .cache/run/server.log` ≥ the previous count (24 on 2026-11-16) |
| site | `pnpm --filter @mapcraft/site build` | not timed | exit 0 (the sitemap `site` warning is known) |
| json | `node -e "for (const f of process.argv.slice(1)) JSON.parse(require('fs').readFileSync(f,'utf8'))" <files>` | instant | exit 0 |
| packs | `node scripts/build-packs.ts` | seconds | both zips are written to `app/src-tauri/resources/` |
| boot-self | `bash scripts/boot-test.sh tests/boot/ok` exits 0 **and** `bash scripts/boot-test.sh tests/boot/broken` exits 1 | ~3 min | both |

To run boot tests in parallel, give each one `BOOT_RUN=<task id>`. Its log is then `.cache/run/<task id>/server.log`.

## Matrix

| Changed path | Per task (accept) | Full (Finish) |
|---|---|---|
| `app/src/core/gen/**`, `app/src/core/mapFile.ts`, `tests/sample-map/**` | test + sample | test + build + sample |
| `app/src/core/data/registries/**`, `app/src/core/versions.ts` | test + sample | test + build + sample (once per supported version: `MC_VERSION=<v> node scripts/gen-sample.ts`, boot with `--version <v>`) |
| other `app/src/core/**` | test | test + build |
| `app/src/**/*.ts` outside core | test + lint | test + build |
| `app/src/**/*.vue`, `app/src/i18n/**`, `builtin/*/lang/**` | lint | build |
| `app/src/mapData.ts` | test + lint + sample | test + build + sample |
| `datapack/**` | func | func + sample (generated functions call `mapcraft:` functions) |
| `resource-pack/**` | json on the changed `.json` files + packs | packs + build |
| `app/src-tauri/**` | cargo | cargo + build |
| `app/package.json`, `pnpm-lock.yaml`, root `package.json` | `pnpm install --frozen-lockfile` + test | + build |
| `scripts/boot-test.sh` | boot-self | boot-self + func |
| `scripts/gen-brush.ts` | rerun it, then check `git diff --stat datapack/` matches the intent, then func | func |
| `scripts/gen-sample.ts` | sample | sample |
| `scripts/gen-registries.sh` | rerun it, then `git diff --stat app/src/core/data/` matches the intent, then test | test + build + sample |
| `scripts/build-packs.ts` | packs | build |
| `site/**` | site | site |
| `.github/workflows/**` | read the file: jobs only call `scripts/` and `pnpm` | same |
| `*.md` docs only | none | none |

## What the checks don't prove

- **Boot tests** prove that data loads on a real server of the `--version` given (default: the latest), not that it behaves correctly in game.
  - Datapack behavior gets a functional case in `tests/boot/mapcraft-tests`.
  - Anything else in game goes to *User TODOs*, with the matching `TESTING.md` step.
- **The UI** has no automated test. Vue and desktop changes go to *User TODOs* ("`pnpm dev:app` → <what to click> → <what to expect>"), except pure logic moved into a tested `.ts` file.
- **Snapshots** prove the output is stable, not that it is right. When a generator's output changes, the sample boot is the real check.
- **Installer builds** (`pnpm build:app`) need downloads and a signing key. They are never a check here.
