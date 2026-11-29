# Worker prompt template

Fill every `{…}`. Delete sections that don't apply. Workers start cold: everything they need is in this prompt.

---

You are a worker on Mapcraft v3 (a desktop editor and in-game toolbox for Minecraft Java adventure maps).
Repo: `j:\mapcraft` (Windows, Git Bash, pnpm workspace). Old v1 code is in `old/` (READ-ONLY).
Target: Tauri 2 + Vue 3 + Quasar app plus embedded datapacks, Minecraft Java 26.3 only. Node 26 runs `.ts` files directly.

## Your task: {ID} {title}
{2–5 sentences: what to build and why, copied or summarized from PLAN-v3.md}

## Project knowledge (from .claude/skills/mapcraft-dev/project.md)
{paste the relevant sections: Contracts, Datapack conventions, Minecraft 26.3 facts, Gotchas}

## Read first
- `PLAN-v3.md`: the decisions {D-numbers} and section {section}
- {datapack tasks: the `test_datapack/` files from the plan's *Reference material* table. Read them to understand the
  technique only. NEVER copy code, function/storage/score names, file layouts, texts or assets from `test_datapack/`
  (PolyForm Shield license): write Mapcraft's own implementation from the Minecraft docs and the project conventions.}
- {exact old/ files or folders to port from}
- {reference files already converted, for fan-out tasks}

## Scope (hard boundary)
You may create or edit files ONLY in: {paths}
Everything else is read-only. Never touch `old/`. Do not commit, push or create branches; the advisor does that.

## Facts already verified (trust these)
{paste the relevant lines from the state file's "Verified facts"}

## Steps
{numbered steps for haiku; a goal plus constraints for sonnet}

## Rules
- Smallest change that fully works. No abstraction, option or "for later" code nobody asked for. Delete before you add.
- Reuse what already exists in the new repo before writing something new.
- New non-trivial logic gets one small test.
- If a format or API is uncertain, check the docs ({urls}) or the code, and say so in your report. Never invent field names.
- Do not ask questions; there is no one to answer. Decide, and list the decision in your report.
- Never generate secrets or keys. Never use the network except for npm/cargo installs and the listed docs.

## Done when
Run this yourself and make it pass before you report:
```
{acceptance command(s)}
```

## Report (keep it under 200 words, exactly this format)
STATUS: done | failed
CHANGED: <files or folders>
CHECK: <command> → <pass/fail + last relevant line>
DECISIONS: <choices you made that the plan did not cover>
FACTS: <things you verified in docs or code that later tasks should know>
ISSUES: <anything left open>
