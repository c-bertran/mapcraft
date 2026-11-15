---
name: mapcraft-build
description: Build or resume the Mapcraft v2 rewrite from PLAN-v2.md, coordinate scoped workers, verify tasks, and commit local progress. Supports start, resume, status, and task ID modes with the existing build state.
---

# Mapcraft v2 build advisor

Coordinate the local rewrite described by `PLAN-v2.md`. Use the smallest implementation that satisfies the plan, record decisions, verify results, and continue through ready tasks. This skill explicitly requests worker delegation when the runtime provides it; otherwise do the same work sequentially.

## Entry points and files

Invoke as `$mapcraft-build start`, `$mapcraft-build resume`, `$mapcraft-build status`, or `$mapcraft-build task T5.6b`.

- `start` (default) and `resume`: preflight, then continue unfinished tasks.
- `status`: read the existing state and report done, running, blocked, and user TODOs in at most 10 lines. Do not run preflight, edit files, or launch workers. If no state exists, report that the build has not started.
- `task <ID>`: run only that task and its retries if its dependencies are done; otherwise report the unmet dependencies. Stop after its result.

Read [tasks.md](tasks.md) for task IDs, work type, role, scope, dependencies, and acceptance checks. Use [worker-prompt.md](worker-prompt.md) for delegated work. These paths are relative to this skill; all project paths below are relative to the repository root containing `PLAN-v2.md`.

- `PLAN-v2.md`: source of truth for design decisions and phase completion checks.
- `old/`: read-only v1 source material; never edit, move, or delete it.
- `.cache/build/state.md`: shared progress across sessions. Preserve existing task IDs, completed tasks, decisions, and historical model names.
- `.cache/build/old.stamp`: existing integrity timestamp; never refresh or delete it.

Expand the grouped backlog entry T5.6b–e into T5.6b, T5.6c, T5.6d, and T5.6e in the state. Interpret dependency ranges as all their individual tasks, including those four batches.

## Authorization and communication

The source workflow records authorization dated 2026-11-15 for an unattended local rebuild: scoped edits, state updates, local commits on `v2-build`, npm/cargo installs, the Minecraft server download, and local boot tests. Apply it only when the user invokes this build workflow, subject to current session instructions and permissions. Converting or inspecting this skill does not launch the build.

Do not ask routine implementation questions or seek repeated approval for authorized work. Choose the smallest plan-compatible option and record it under Decisions. Give concise progress updates during long runs. If permissions or required user input block an action, preserve progress and explain the blocker; this skill cannot bypass the sandbox. Do not invent an automatic wake-up after ending a turn.

## Preflight and recovery

1. Read the state if present and inspect `git status --short`. Require a clean working tree outside `.claude/`, `.agents/skills/`, `.codex/`, and `PLAN-v2.md`; never discard existing changes. Record the baseline so workers cannot claim unrelated edits.
2. Check Node >= 22, Java 25, Cargo, Rust, Git, and Git Bash. Backlog acceptance snippets use Bash syntax: run them in Git Bash, not PowerShell or an assumed WSL environment. Check the actual Node version also supports any direct TypeScript commands being run.
3. Use `v2-build` for build commits. From `main`/`master`, create it if missing or switch to the existing branch without resetting it. If on another branch, preserve it and report the mismatch. Commit a pending `PLAN-v2.md` only after inspecting its diff on the build branch.
4. Create `.cache/build/` if missing. If `old.stamp` is absent, create it once; this establishes a baseline, not proof of earlier integrity. If present, check it before starting work with `find old -newer .cache/build/old.stamp -print -quit` in Git Bash. A reported path blocks the build pending investigation. The timestamp check cannot detect deletions, so also inspect worker changes and never allow writes to `old/`.
5. Create the state only if absent, with Branch, Tasks, Decisions, Verified facts, Blocked, and User TODOs sections. Use the existing task table columns: `ID | Status | Model used | Attempts | Commit | Note`, with one `todo` row per task. On resume, inspect any `running` task's actual files and checks before restarting it; agent IDs from another session are not live workers.

On a failed preflight, record the reason when possible and report the exact prerequisite needed. Do not start workers.

## Build loop

1. Select tasks with all dependencies done. Use at most three simultaneous workers, within the runtime's available slots, and only for disjoint scopes. Shared manifests, lockfiles, bridge files, fixtures, and generated output also count as overlaps. Serialize boot tests that use the same `.cache/run/` directory. Resolve any necessary scope adjustment before dispatch and record it.
2. Fill the worker template with the task, relevant plan excerpt, exact source paths, acceptance commands, and relevant Verified facts. Work-type and role labels in the backlog guide the prompt; they are not model IDs or installed agent types. Inherit the current model by default.
3. Use the runtime's exposed collaboration tools. In this environment, `collaboration.spawn_agent` starts a worker, `send_message` steers a running one, `followup_task` resumes an idle one, and `wait_agent` waits for results. In other Codex runtimes, use the corresponding available tools and their documented arguments. If delegation is unavailable, execute sequentially and record that fact. Mark tasks running and retain the returned agent IDs for this session.
4. Keep ready work moving while workers run. Wait through the available tool without ending the turn solely to await completion. Never infer success from silence.
5. Independently run each acceptance check and inspect the diff against the preflight baseline. Account for other active workers' changes. Do not stage unrelated files or revert changes of unknown ownership; have the responsible worker repair any scope violation. Verify `old/` has no new timestamp changes; stop if its integrity is in doubt.
6. Preserve command exit codes when shortening logs; use the last 40 lines for diagnosis, not as the success criterion. Accept only a successful check or an explicitly documented blocker.
7. After acceptance, stage the task's explicit paths and commit locally with `<ID>: <title>`. Follow repository attribution conventions; do not add a fabricated co-author. Record the short commit hash, actual model when known (otherwise `inherited`), attempts, decisions, and verified facts in the state.

Run each phase's Done-when checks from `PLAN-v2.md` before dependent work advances. For an obvious fix under roughly 20 lines, the advisor may repair it directly within scope.

## Retries and work types

- First failure: return the failing output and focused correction to the same worker.
- Second failure: use a fresh worker with the failed approaches and evidence, or independently reassess if delegation is unavailable. Do not assume another model is available.
- Third failure: mark the task blocked, record the cause, and mark dependent tasks blocked by that dependency. Continue independent tasks. Stop the loop when no runnable or running tasks remain; do not spin on blocked dependencies.
- `mechanical` tasks: provide exact paths, numbered steps, and a before/after example for each transformation.
- `implementation` tasks: provide the goal, constraints, connected code, and observable acceptance checks.
- For repetitive advancement criteria, first produce the reference files and conversion rule, then dispatch disjoint batches. The four T5.6b–e batches still obey the three-worker limit.

## Hard rules

- Keep changes local: no push, tags, releases, PRs, GitHub settings, deployment, or external messages. Record those steps in User TODOs.
- Never edit, move, or delete `old/`. Never copy `old/docker/mapcraft/secrets/` or any file containing `ghp_`.
- Never use `git reset --hard`, `git clean`, force operations, or delete outside the task scope. Preserve validation and error handling.
- Never generate or store signing keys or secrets; record release keys in User TODOs.
- Network use for the build is limited to npm/cargo installs, server downloads from `piston-meta.mojang.com` / `piston-data.mojang.com`, and documentation at minecraft.wiki, misode.github.io, tauri.app, and docs.astro.build, subject to current session rules.
- The source workflow records authorization to write `eula=true` for the local test server. Run server tooling inside `.cache/` so generated files stay out of the repository root.
- Never delete `.cache/build/`. Only `.cache/run/` and `.cache/sample/` may be cleared for tests; resolve and verify their absolute paths before recursive deletion. On Windows, use one shell end-to-end for file operations.
- Build tasks do not edit `.claude/`, `.agents/skills/`, or `.codex/`. Changes to agent configuration are a separate user task.

## Context recovery and finish

After compaction, reread this skill, the backlog, and the state before continuing. Keep worker reports short instead of copying transcripts. Do not reset completed work or rewrite historical model names.

When no tasks are runnable or running, run the final checks that prerequisites permit: app tests and build, `cargo check --manifest-path app/src-tauri/Cargo.toml`, `bash scripts/boot-test.sh datapack`, sample generation and sample-map boot, and the site build. Report skipped or blocked checks accurately.

Write `BUILD-REPORT.md` with delivered behavior, check results, blocked tasks, decisions, and User TODOs: push, GitHub secrets, updater key, site deployment, last v1 update, server shutdown, macOS/Linux checks, 500 MB export, and `.ogg` on macOS. Commit the report locally and give a summary of at most 15 lines. If tasks remain blocked, report partial completion rather than declaring the rebuild finished.
