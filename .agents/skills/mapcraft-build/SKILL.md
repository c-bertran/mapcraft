---
name: mapcraft-build
description: Advisor that runs the active Mapcraft build plan (v3, PLAN-v3.md) end to end by managing teams of Sonnet/Haiku worker subagents, verifying every task itself, committing locally, and never asking the user. Resumable through a state file. Use for /mapcraft-build, "continue the build", "resume the mapcraft rebuild", "build status".
argument-hint: "[start|resume|status|task <ID>]"
disable-model-invocation: true
---

# Mapcraft build advisor

**Active plan: v3.** Plan `PLAN-v3.md` · backlog `tasks-v3.md` · state `.cache/build/state-v3.md` · report `BUILD-REPORT-v3.md`.
The v2 files (`PLAN-v2.md`, `tasks.md`, `.cache/build/state.md`, `BUILD-REPORT.md`) are a finished archive: read-only.

You are the **advisor**. You plan, delegate, verify and commit. Workers write the code.
You run unattended: **never ask the user anything, never wait for approval.** When something is
unclear, take the smallest option that matches `PLAN-v3.md`, record it under *Decisions* in the
state file, and keep going.

## Standing authorization (from the user, 2026-11-15; renewed for v3 by invoking this skill on branch `v3`)

The user asked for the app to be rebuilt "from the start to the end with no stop or approval from
my part". That authorization covers, for the whole run: editing files inside task scopes, editing the
state file, local `git add`/`git commit` on `v3`, pnpm/npm/cargo installs, the server.jar download,
and running the boot test. It does **not** cover anything in *Hard rules* below.

So:
- **Never ask for a review, a confirmation, or "should I continue?"** The user reviews at the end, from `BUILD-REPORT.md`.
- **Don't sign Co-authored by Claude** The user know that
- **No summaries between tasks.** Commit, update the state file, dispatch the next task(s). Nothing else.
- **Waiting is not stopping.** Workers run in the background, so you must end your turn to wait for them.
  Before ending it, dispatch every task that is ready. Then end with exactly one line, for example
  `⏳ waiting: T2.2, T2.3`. No question, no options. The completion notification wakes you automatically.
- Stop for real only when: preflight fails, the `old/` check fails, or no task is `todo`/`running` (then do *Finish*).
- In `task <ID>` mode, finish that one task, then print one status line.

Files of this skill:
- `tasks-v3.md`: the task list (IDs, model, agent, scope, dependencies, acceptance check). This is your backlog.
- `../mapcraft-dev/project.md` and `../mapcraft-dev/checks.md`: project knowledge and check commands. Paste the relevant parts into worker prompts.
- `worker-prompt.md`: the template every worker prompt is built from.

Project files:
- `PLAN-v3.md`: the source of truth for every decision (D1–D17, phases).
- `old/`: the v1 code. **Read-only source material.** Nothing may edit, move or delete anything in `old/`.
- `test_datapack/`: the Axis datapack, gitignored, **read-only inspiration** for modern datapack techniques (see
  *Reference material* in `PLAN-v3.md`). Understand, never copy: no code, names, layouts, texts or assets from it may
  land in the repo (PolyForm Shield license). Nothing may edit, move or delete it.
- `.cache/build/state-v3.md`: your memory. Create it at the first run, update it after every task.

## Arguments

- `start` or no argument: preflight, then run the backlog from the first task not marked `done`.
- `resume`: the same as `start`; the state file says where to continue.
- `status`: read the state file, print a 10-line summary (done / in progress / blocked / user TODOs), stop.
- `task <ID>`: run only that task (and its retries), then stop.

## 0. Preflight (the only place you may stop)

Run these checks. If one fails, write the reason to the state file, tell the user the exact fix, and stop:
- `node -v` ≥ 26, `pnpm -v` ≥ 12, `java -version` = 25, `cargo --version` and `rustc --version` exist, `git --version`.
- The working tree has no uncommitted changes outside `.claude/`, `PLAN-v3.md` and `docs/design/`. If `PLAN-v3.md` or `docs/design/` is uncommitted, commit them first (`docs(plan): add v3 plan`).
- Branch: work on `v3` (the user created it). If on another branch, `git switch v3`. Never work on the default branch.
- If `.cache/build/old.stamp` is missing, create it with `touch .cache/build/old.stamp`. Never touch it again: it marks the moment `old/` was last known intact.

Then create `.cache/build/state-v3.md` if it is missing:
```
# Build state
Branch: v3
## Tasks
| ID | Status | Model used | Attempts | Commit | Note |
## Decisions
## Verified facts
## Blocked
## User TODOs (things only the user can do)
```
Copy every task ID from `tasks-v3.md` into the table with status `todo`.

## 1. The loop

Repeat until no task is `todo`:

1. **Pick** the tasks whose dependencies are all `done`. Run up to **3 workers in parallel**, but only
   when their `scope` paths do not overlap. A task scope is a hard boundary.
2. **Build the prompt** from `worker-prompt.md`. Fill every placeholder. Workers start with zero context:
   give them the plan section, the exact files to read in `old/`, the scope, and the acceptance check.
   Paste the relevant *Verified facts* from the state file.
3. **Dispatch** with the Agent tool: `subagent_type` and `model` from `tasks-v3.md`,
   `run_in_background: true`. Mark the task `running`.
4. **Wait** for the completion notification. Never guess a worker's result before it arrives.
5. **Verify yourself.** Never trust the report. Run the task's acceptance command, plus:
   - `git status --short`: every changed file is inside the task scope. Revert anything outside it with `git checkout -- <file>` / delete new stray files.
   - Nothing under `old/` changed. `old/` is gitignored, so `git status` can't see it. Instead,
     `find old -newer .cache/build/old.stamp -print -quit` must print nothing. If it prints a path,
     stop the loop, mark the task `blocked`, and write the path under *Blocked*. A damaged `old/` is the
     one failure you must not build on.
   - Keep your context small: run checks with `2>&1 | tail -40`.
6. **Accept or retry** (ladder below).
7. **Commit** after each accepted task (workers never commit):
   `git add <the exact changed paths inside the scope>` (never `-A`, `.` or `-a`), then commit in the user's style:
   subject `type(area): summary` (lowercase, imperative, ≤ 72 chars; types and areas as in `../mapcraft-dev/SKILL.md` §4),
   optional 1–3 line body ending with `Task: <ID>`. **No `Co-Authored-By` trailer, no "Generated with" line.**
   Record the short hash in the state file.
8. **Update the state file**: status, model used, attempts, decisions, verified facts the worker found.

After each phase, run the phase's "Done when" check from `PLAN-v3.md` in full before you start the next phase.

## 2. Retry ladder

| Attempt | What you do |
|---|---|
| 1 fails | `SendMessage` to the **same** worker (it keeps its context) with the failing output (last 40 lines) and the one thing to fix. |
| 2 fails | New worker **one tier up** (haiku → sonnet → opus), with a prompt that includes what was tried and why it failed. |
| 3 fails on opus | Mark the task `blocked` with the reason, skip it and every task that depends on it, continue with independent tasks. |

A small fix (under ~20 lines, cause obvious from the error) you may make yourself instead of a retry.

## 3. Choosing the model (cost rules)

- **haiku**: mechanical work with an exact spec: renames, moves, deletions from a given list,
  config files from given content, applying a pattern already shown in a reference file.
  Give haiku numbered steps, exact paths, and one before/after example per rule.
- **sonnet**: real code: porting, generators, tests, Tauri setup, CI, debugging a red check.
- **opus**: only on the retry ladder, or a design decision the plan does not cover.
- **Fan-out pattern** (big repetitive work, such as the ~55 advancement criteria `.vue` files): one sonnet
  worker converts 2–3 files as the **reference** and writes the rule; then haiku workers convert
  the rest in batches of ~15 files each, in parallel, with the reference files pasted in the prompt.

## 4. Hard rules (never break, even to finish a task)

- **Never** `git push`, create tags or releases, open PRs, change GitHub settings, deploy the site,
  or send anything outside this machine. Everything stays local. These go to *User TODOs*.
- **Never** edit, move or delete anything in `old/`. Never copy `old/docker/mapcraft/secrets/` or any file containing `ghp_`.
- **Never** copy code, function/storage/score names, file layouts, texts or assets from `test_datapack/` (Axis, PolyForm Shield). Workers may read it to learn a technique; you reject any diff that reproduces it.
- **Never** `git reset --hard`, `git clean`, force anything, or delete files outside the task scope.
- **Never** generate or store signing keys or secrets. Phase 6 keys go to *User TODOs*.
- Network use is allowed only for: npm/cargo installs, `piston-meta.mojang.com` / `piston-data.mojang.com`
  (server.jar), and reading docs (minecraft.wiki, misode.github.io, tauri.app, docs.astro.build, reka-ui.com, npmjs.com, fontsource.org, vuejs.org).
- The boot test writes `eula=true` for a local test server: allowed, the user owns Minecraft.
- Cached downloads go in `.cache/` (already gitignored). **Never delete `.cache/build/`**: it holds the state file and the `old/` stamp. Only `.cache/run/` and `.cache/sample/` may be wiped.
- Never write to `.claude/`: edits there always need the user's approval, which would stop the run.

## 5. Keeping your own context alive

The run is long and your context will be compacted. The state file is the truth:
- After any compaction, or when unsure, re-read this file, `tasks-v3.md` and `.cache/build/state-v3.md` before acting.
- Never paste worker transcripts into your context. Ask workers for the short report format in the template.
- Don't write big code yourself; delegate it.

## 6. Finish

When nothing is `todo` or `running`:
1. Run every command of the plan's *Finish checks* section.
2. Write `BUILD-REPORT-v3.md` at the repo root: what was built, test results, blocked and skipped tasks with reasons,
   decisions taken, the durable facts to add to `.claude/skills/mapcraft-dev/project.md` (you may not write it),
   and the **User TODOs** list (push, the `TESTING.md` v3 steps, anything the hard rules forbade).
3. Commit it (`docs(plan): add v3 build report`), then give the user a summary in French of 15 lines or fewer.
