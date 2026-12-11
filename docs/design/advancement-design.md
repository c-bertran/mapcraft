# Advancements: design (step 1)

Branch `v3`, 2026-12-11. Request: redo the `advancement` builtin "with our new approach and interface". Outcome proposed here:

- One builtin, two uses kept apart in the data and the UI: **progression** (tabs and trees the player sees, with
  toasts) and **detectors** (hidden, one-shot-then-rearmed advancements that turn any of the 58 vanilla triggers into a
  map event).
- Both become **flow event sources** through the same mechanism as zones and cutscenes: `rewards.function` calls a
  function tag `#mapcraft-data:on/advancement/<id>/done`. The module also declares a condition (*has advancement*) and
  an action (*grant / revoke*).
- The 56 hand-written criteria panels become **one schema-driven form** with progressive disclosure.

No app code here: this document, then the mockups in `docs/design/advancement-mockups/` (another worker).

Read with: `docs/design/trigger-flow-design.md` (flows, the node registry, §4), `.claude/skills/mapcraft-dev/project.md`.

## Decisions

- **A-D0** Design first, mockups next, no app code in this step (the user, 2026-12-11).
- **A-D1** (A-Q1) One builtin: progress tabs and detectors together (the user, 2026-12-11).
- **A-D2** (A-Q2) Game-like canvas with drag to reparent, drawn as close as possible to the real advancement screen
  (the game's own frame and background sprites, read from the client jar) (the user, 2026-12-11).
- **A-D3** (A-Q3) `rewards.function` is **kept** as an optional field, so the vanilla model stays readable; flows
  stay the recommended way to react (the user, 2026-12-11).
- **A-D5** (A-Q5) No criterion events: too complex (the user, 2026-12-11).
- **A-D6** (A-Q6) The criteria schema is **generated from SpyglassMC `vanilla-mcdoc`** (MIT, pinned `ref`,
  `api.spyglassmc.com/vanilla-mcdoc/symbols`), per supported version, by a script run at each version bump. The
  generated files live **in the builtin** (`app/src/builtin/advancement/`), not in `core/`; the generator imports them
  by relative path (erasable TS / JSON only). A coverage test against the vanilla advancements stays. Findings that
  decided it (2026-12-11): 58/58 triggers in 26.3 and 26.4; the CONVERSION appendix is wrong on `fall_after_explosion`
  (`cause`, not `source`) and misses `item_durability_changed.delta` and `bee_nest_destroyed.state`; the generator's
  hand list of wrapped entity fields misses `cause`. Boot probe (26.3 and 26.4): only
  `{type: entity_properties, entity: this, predicate: {"minecraft:entity_type": …}}` loads; a bare or old-style
  predicate makes the server refuse the **whole** datapack, so the sample fixture needs a criterion with a predicate
  (the user, 2026-12-11).
- **A-D9** Mockups approved. The tab canvas is built on **Vue Flow** (`@vue-flow/core`), the flow editor's library,
  not on hand-made SVG (the user, 2026-12-12).
- **A-D7** (A-Q7) Hiding the vanilla tabs is **in this rework**, as a map setting (method to probe first) (the user, 2026-12-11).
- **A-D4** (A-Q4) Read-only JSON of the whole file + editable raw conditions per criterion (the user, 2026-12-11).
- **A-D8** (A-Q8) Title and description as in the current editor: text, colour, bold, italic, underlined,
  strikethrough, obfuscated, with a live preview (the user, 2026-12-11).

## 0. What exists (HEAD `e61c7d1`)

- **Data** (`core/mapFile.ts:215`): `advancements: list(named)`, where `named = v.strictObject({ name, data:
  v.record(v.string(), v.unknown()) })` (`mapFile.ts:13`). Nothing under `data` is checked. The editor stores
  `{ background, data: <tree> }`; the tree is nested: `{ id: "0", data: { display, criteria[{name, trigger,
  conditions}], requirements, rewards, utility? }, children: [...] }` (`builtin/advancement/model.ts:202-243`; sample in
  `tests/sample-map/mapcraft.yaml:337`). Node ids are strings `"0"`, `"1"`… (`lib/handleAdv.ts:15`).
- **Generator** (`core/gen/advancement.ts`, owned folder `data/mapcraft-data/advancement`, `app/src/mapData.ts:19`):
  one folder per tree named after `slug(name)` (`:86`), one file per node: `root.json`, then `<childId>.json` (`:94`);
  `parent` = `mapcraft-data:<dir>/<name>`. It cleans empties (`:11-25`), wraps the root entity predicates in
  `minecraft:entity_properties` (`:8`, `:41-43`, also each `victims` entry), drops unknown triggers (`:51`), drops a
  node without criteria **and its whole subtree** (`:54`, `:91`), drops `display` unless title, description and icon are
  all set or when `utility` is on (`:60`), rewrites the background texture path into an asset id (`:73`). Test:
  `core/gen/advancement.test.ts` (snapshot, wrapping, parent link, dropped trigger, `victims`).
- **Editor** (`builtin/advancement/`): a v1 port converted to the kit.
  - `main.vue`: list of trees (left), home-made tree (`components/graph/tree.vue`, `row.vue`, `line.vue`), tabs
    Root/Display/Criteria/Requirements/Rewards below (`main.vue:16-26`), buttons Save / Generate / Delete (`:10`),
    5-minute autosave (`:187`).
  - `store.ts` + `lib/handleAdv.ts`: module-level refs; the selected node is a **deep clone** (`handleAdv.ts:53-81`)
    written back by id on save (`:143-170`).
  - Criteria: `components/tab/criteria/main.vue` is a 474-line `v-if` chain (`:33-262`) over **56 panels** (one `.vue`
    per trigger; `tick` and `impossible` are inline, `:110`, `:217` → 58 = `trigger_type`). Panels compose 13 shared
    predicate editors in `components/interface/` (item, entity, location = `biome.vue`, damage, damage type = `type.vue`,
    distance, effect, enchantment, equipment, fluid, block, light, slot), `components/type/` (number range, state,
    tags…) and `components/select/` (block/item, entity, dimension, frame, gamemode…).
  - `lib/registry.ts`: vanilla id lists from `activeRegistries()` (block, item, entity_type, enchantment, mob_effect)
    and `splitIdOrTag`; `lib/reduceJson.ts` a second cleaner; `interfaces/1.17_1.19.ts`, `1.20.ts` v1 types still imported
    (`tab/criteria/player_killed_entity.vue:23`).
  - `CONVERSION.md`: the 1.21 → 26.3 rules and an **appendix listing the conditions fields of each of the 58 triggers**,
    spot-checked against the vanilla 26.3 advancements in `.cache/reports/26.3/data/minecraft/advancement/`.
- **Flows**: no node, no event; the only hook is the free-text `rewards.function`.
- **The repo's own detector pattern**: `datapack-editor/data/mapcraft_editor/advancement/click/right.json` (two
  `player_interacted_with_entity` criteria, `requirements [["click","overlay"]]`, `rewards.function`) and
  `function/click/right.mcfunction:2` (`advancement revoke @s only mapcraft_editor:click/right` first).

Defects this design removes:

| # | Defect | Cause |
|---|---|---|
| D1 | Renaming a tree changes every advancement id: players lose their progress, selectors and user packs break | ids are `slug(name)` + node id (`gen:86-94`); two trees with the same slug get `_` suffixes by list order |
| D2 | Any shape is accepted in `mapcraft.yaml`; errors show up only at game load, or never | `named` = `record<unknown>` (`mapFile.ts:13`) |
| D3 | A node without criteria silently removes its whole subtree; an unknown trigger and an incomplete display vanish | generator drops instead of reporting (`gen:51`, `:60`, `:91`); no Problems list |
| D4 | No reparenting; deleting the root's children removes all of them; edits can be lost | nested tree, `removeChildren` on root = `delete children` (`handleAdv.ts:136`); clone-and-write-back state, saves on select / 5 min |
| D5 | Save and Generate do the same thing; no undo toast; undo drops the selection | both call `persist` (`main.vue:155-160`); `onRestore` resets the store (`:185`) |
| D6 | 56 hand-written forms, each partial (CONVERSION rule 2 keeps only fields that had a component); every trigger change is a new file | one `.vue` per trigger, `v-if` chain |
| D7 | Icon NBT is edited but never written; item `components` cannot be set | `display.vue:51-54` vs `gen:65` (`icon: { id }`) |
| D8 | `rewards.function` is free text and defaults to the `minecraft:` namespace | `tab/rewards.vue:41-50` |
| D9 | No link to flows: an advancement cannot start, test or be granted by map logic | the builtin predates flows |
| D10 | Criteria get random names (`default_3fa2…`), shown in requirements and in `revoke … <criterion>` | `criteria/main.vue:419-423` |
| D11 | "Utility" (no display) is the only detector notion and it fires once per player, ever | no revoke (`display.vue:3-8`, `gen:60`) |
| D12 | English labels hard-coded ("Root", "Criteria name", aria labels); a stray `@/app/store/map` line after `</style>` | `main.vue:17-18`, `criteria/main.vue:18`, `main.vue:296` |

## 1. What the tools of the trade do

| Tool | Model | Taken here |
|---|---|---|
| Vanilla format ([Advancement definition](https://minecraft.wiki/w/Advancement_definition)) | Fields `parent`, `display{icon{id,count,components}, title, description, frame, background, show_toast, announce_to_chat, hidden}`, `criteria`, `requirements`, `rewards{experience, recipes, loot, function}`, `sends_telemetry_event`. A root with display makes a **tab**; the tab appears once any advancement of its tree is granted. `hidden` hides the advancement and its children until done, no effect on a root itself. No position field | the data model maps 1:1 to these fields; no x/y stored (§4.2) |
| Vanilla screen (same page; vanilla files in `.cache/reports/26.3/…/advancement/story/root.json`) | One tab per root, background `minecraft:gui/advancements/backgrounds/stone`, frames task / goal / challenge, the client lays the tree out itself | the canvas is a **preview** with the game's look; frame and toast shown as the player sees them |
| misode's generator ([misode.github.io/advancement](https://misode.github.io/advancement/)) | Page offers 26.2, 26.3, 26.4. Form built from a schema (the repo, MIT, describes generators in **mcdoc** and points to SpyglassMC `vanilla-mcdoc`; that the vanilla generators read `vanilla-mcdoc` is *unverified*); optional fields added on demand; JSON beside the form | schema-driven form (§4.4), fields added on demand, JSON preview |
| Adventure-map practice ([Commands/advancement](https://minecraft.wiki/w/Commands/advancement), [Function](https://minecraft.wiki/w/Function_(Java_Edition))) | A hidden advancement whose `rewards.function` revokes it (`advancement revoke @s only …`) then reacts: a cheap listener for game events (this repo's `click/right`). The reward function runs as the player who completed it; function tags are not allowed there | **detectors** (§2.3), the `fire` function (§3.2) |
| Selector `advancements=` ([Target selectors](https://minecraft.wiki/w/Target_selectors)) | `@a[advancements={story/smelt_iron=true}]`, per criterion `{adventure/kill_all_mobs={witch=true}}` | the *has advancement* condition (§3.3) |
| Quest books / quest trees (FTB Quests, RPG Maker-like quest plugins; *from practice, not checked*) | Chapters of quests, dependencies, tasks (item, kill, location), rewards incl. a command; the tree is edited on a canvas | tab = chapter; the canvas reparents by drag; "reward = command" becomes "event → flow" |
| Godot / n8n inspectors (see trigger doc §1) | Inspector of collapsible sections with a one-line summary; nodes declared by modules | inspector with `McSection` summaries; nodes in `core/flow/nodes/advancement.ts` |

Trigger timing that matters for detectors (wiki): `location` fires every 20 ticks, `tick` every tick, `impossible`
never (commands only), `using_item` every tick of continuous use.

## 2. Model

### 2.1 What an advancement is in v3

An **advancement** is one vanilla advancement file, with a stable integer id. It is either:

- **progress**: visible (it has a display), placed in a **tab** by its `parent` chain; a root (no parent) is the tab.
  It completes once per player; completing it fires the flow event *advancement obtained*.
- **detector**: no display, no parent, never seen by the player. When it completes, it is **revoked at once** and fires
  the same event, so it fires again next time. It is the way to turn a vanilla trigger ("kills a zombie", "uses an item
  on a block", "eats", "changes dimension"…) into a flow event. "Once" is the flow's own `limit` (once per player /
  per map), not the detector's.

### 2.2 `mapcraft.yaml` (no migration, no version bump)

`advancements` is replaced; the file stays `version: 2`. An old file (`advancements[{name, data}]`) is refused by the
strict schema; the user resets the test map. Flat list, `parent` by id (no nesting: reparenting is one field).

```yaml
advancements:
  - id: 1
    kind: progress
    name: Le phare                     # editor label; also the default title
    display:
      icon: minecraft:spyglass         # → display.icon.id
      title: Le phare                  # plain text, or a text component object (A-Q8)
      description: Trouver l'entrée
      frame: task                      # task | goal | challenge
      background: minecraft:gui/advancements/backgrounds/stone   # root only (no parent)
      show_toast: true
      announce_to_chat: false
      hidden: false
    criteria:
      - { name: arrive, trigger: tick }
  - id: 2
    kind: progress
    name: La clé
    parent: 1
    display: { icon: minecraft:trial_key, title: La clé, description: Ramasser la clé du gardien, frame: goal }
    criteria:
      - name: cle
        trigger: inventory_changed
        conditions: { items: [ { items: minecraft:trial_key } ] }
    requirements: all                  # all (default) | any | [[a, b], [c]] = (a or b) and c
    rewards: { experience: 50, recipes: [], loot: [] }
  - id: 9
    kind: detector
    name: Mange une pomme dorée
    criteria:
      - name: eat
        trigger: consume_item
        conditions: { item: { items: minecraft:golden_apple } }
```

Schema (valibot, `strictObject` everywhere, `v.variant('kind', …)`):

- `id` ≥ 1, unique; `name` non-empty. `criteria` ≥ 1 (the game rejects an advancement without criteria).
- criterion `name`: `[a-z0-9_]{1,32}`, unique in its advancement (used in selectors and `revoke … only <adv> <criterion>`);
  `trigger`: an id of `trigger_type` without `minecraft:` (checked against the map's version at generation, Problems
  otherwise); `conditions`: `record<unknown>` whose **top-level keys** are checked against the trigger table (§4.4); the
  nested predicates stay the game's own JSON, as today (CONVERSION.md "How it works").
- progress: `parent?` names an existing *progress* id; no cycle (same walk as `rigRefs`, `mapFile.ts:117-124`);
  `background` only on a root; `display` required (icon, title, description; `frame` default `task`, `show_toast`
  default true, `announce_to_chat` default false, `hidden` default false: Mapcraft's defaults, always written out, so
  the vanilla defaults do not matter).
- detector: no `parent`, `display`, `rewards` (`strictObject` refuses them).
- `rewards.function` is **gone** (D8): reacting is a flow's job (A-Q3).

### 2.3 Trees and tabs

A tab = a root and every progress advancement whose `parent` chain reaches it. The editor shows tabs, not files; the
list order is the yaml order (siblings keep it, which is the order the client receives; whether the client's layout
follows it is *unverified*). Editing the tree = setting `parent` (drag on the canvas or the inspector's *Parent* select,
§4.2). Deleting a node with children asks: *delete the branch* or *lift the children to the parent*.

### 2.4 Generated ids

`data/mapcraft-data/advancement/<id>.json` → `mapcraft-data:<id>` (D1). Renaming, reparenting and moving to another tab
keep the id, so player progress survives. Names never reach the game.

## 3. Flows integration

### 3.1 Principle

Same contract as zones (`trigger-flow-design.md` §4): the advancement generator always writes and calls a function tag;
the flow generator lists the entry of the flows that listen. The reward function and the tag are both in
`mapcraft-data`, so the default datapack is not involved and no macro `call` file is needed.

### 3.2 Events: one function per advancement

Every advancement gets `rewards.function: mapcraft-data:advancement/<id>/done` (functions in a new owned folder
`data/mapcraft-data/function/advancement`; tags cannot be a reward). Detector example (id 9 above):

```json
// data/mapcraft-data/advancement/9.json
{"criteria":{"eat":{"trigger":"minecraft:consume_item","conditions":{"item":{"items":"minecraft:golden_apple"}}}},
 "requirements":[["eat"]],"rewards":{"function":"mapcraft-data:advancement/9/done"}}
```

```mcfunction
# data/mapcraft-data/function/advancement/9/done.mcfunction (detector)
advancement revoke @s only mapcraft-data:9
execute at @s run function #mapcraft-data:on/advancement/9/done
```

```json
// data/mapcraft-data/tags/function/on/advancement/9/done.json (written by the flow generator, empty when no flow listens)
{"values":["mapcraft-data:flow/12/entry"]}
```

A progress advancement's `done` has no `revoke`. `execute at @s` because the wiki only says the reward runs *as* the
player, not where (probe P2). Revoke first, as `click/right.mcfunction` does, so a flow that grants it again sees a
clean state. With the in-game trace on, `done` also prints `advancement 9 "Mange une pomme dorée" (Steve)` through
`gen/trace.ts`.

Gotcha to state in the detector's help: a revoked detector fires again on the next matching game event. For
`inventory_changed` that is *every* inventory change while the item is held; the flow's `limit` (once per player,
cooldown) is the answer, and the inspector suggests it for "state" triggers (`inventory_changed`, `location`, `tick`,
`enter_block`, `effects_changed`).

### 3.3 Node catalogue (`core/flow/nodes/advancement.ts`)

| Type | Kind | Fields | Compiles to |
|---|---|---|---|
| `advancement.done` | event, activator player | `advancement` | tag `advancement/<id>/done` |
| `advancement.has` | condition, needs player | `advancement`, `criterion?` (from its criteria, like `cutscene_event`) | `execute store success score <r> if entity @s[advancements={mapcraft-data:<id>=true}]`, per criterion `{mapcraft-data:<id>={<c>=true}}` |
| `advancement.set` | action | `advancement`, `grant` (bool), `scope` (`only` · `from` · `until` · `through`), `who` | `advancement grant\|revoke @s <scope> mapcraft-data:<id>` through `asWho` |

Plumbing: `'advancement'` added to `MODULES` (`flow/types.ts:14`) and to `FIELD_KINDS` (`:8`) with `criterion`;
`fieldSchema` (`registry.ts`) → `id` / criterion name regex; `missingRefs` (`check.ts`) learns both kinds; the flow
generator's tag set (`gen/flow.ts:18-20`) adds `advancement/<id>/done` for every advancement; `uses.ts` gains
`advancementEvents` / `advancementUsers` for the inspector. Problems: `advancement.has` on a detector (always false:
it is revoked at once) → warning; `advancement.set` grant on a detector → info "fires the event" (if P3 holds).

Not in the first slice (A-Q5): *criterion met* for a multi-criterion progress advancement. The game only runs the reward
when the whole advancement completes; a per-criterion event needs a hidden twin advancement per criterion.

### 3.4 Detectors as the source of "game events"

With detectors, the trigger doc's slice 5 ("item used, mob killed via advancements") needs no new runtime: every one of
the 58 triggers becomes an event through *new detector → flow on `advancement.done`*. The flow node inspector offers
**New detector…** next to its `advancement` select (creates it in `advancements`, opens it in the advancement editor),
as the zone inspector offers *New flow*.

## 4. Editor UI

Kit only (`app/src/ui/`), the recipe and zone pattern: `McSplitter` list | centre | inspector; each edit mutates the
deeply reactive `MapData` and calls `saveMapData` (no Save, no Generate, no autosave timer: D5); errors show as the zone
header's `saveError` chip; delete = toast with *Undo* (`@/app/history`); `onRestore` reloads and keeps the selection when
the id still exists. Mockups: `docs/design/advancement-mockups/` (`index.html`, `progress.html`, `detector.html`).
Builtin tint `k-adv`, icon `dataset` (`mapcraft-ui.html`, builtin tints).

### 4.1 List (left)

Search field + **New** (`McMenu`: *Tab*, *Detector*). Two groups in an `McTree`: **Tabs** (each root, its tree as
children: frame icon, title, `#id`) and **Detectors** (flat: trigger label, `#id`, a chip with the number of flows that
listen). Create dialog: kind, name, and for a detector the trigger (combobox over `trigger_type`, translated labels).

### 4.2 Canvas (centre)

- **Tab selected**: the tab as the game draws it: background texture, frame shapes (task / goal / challenge), icons,
  connecting lines, auto layout (no stored position). Click selects; **drag a node onto another** reparents (drop on
  the background of the tab = no change; onto another tab's node = move tab); the drop target highlights, an invalid
  drop (cycle) is refused. Toolbar: *Add child*, *Toast preview* (renders the toast with the frame's colour).
  On **Vue Flow** (`@vue-flow/core`, already used by the flow editor, A-D9): custom node = frame sprite + icon,
  custom edge = the game's elbow line, positions from the auto layout (not stored), pan/zoom from Vue Flow.
- **Detector selected**: no canvas; the centre shows a sentence: "When *a player eats* *a golden apple* → *3 flows*",
  each part a link to its inspector section or flow.

### 4.3 Inspector (right), `McSection` with summaries

1. **Advancement**: name, kind (read-only after creation), *Parent* select (progress), id.
2. **Display** (progress): icon (`McItemPicker`), title, description, frame (`McSegmented`), toast / chat / hidden
   (`McSwitch`), background (root only, a select of the vanilla backgrounds + free id). Summary: "Goal · toast".
3. **Criteria**: one collapsed section per criterion, summary = trigger label + the first set field ("Kill · zombie").
   *Add criterion* = trigger combobox. Renaming a criterion updates `requirements`.
4. **Requirements** (only with ≥ 2 criteria): `McSegmented` *All* · *Any* · *Custom*; custom shows groups as rows of
   chips, read as "(a or b) and c", a criterion in no group is flagged (Problems).
5. **Rewards** (progress): experience, recipes (`McTags` over the map's recipes and vanilla ids), loot tables (`McTags`).
6. **Events**: *obtained* → the flows listening, *New flow* (as the zone inspector). **Used by**: flows that test or
   grant it.
7. **JSON** (collapsed): the generated file, read-only, with *Copy* (A-Q4).

### 4.4 Criteria: one schema-driven form

A table in core, `core/advancement/triggers.ts` (erasable TS, usable by the generator, the schema check and the UI),
one entry per trigger:

```ts
interface CondField { key: string; kind: CondKind; common?: boolean; list?: boolean }
type CondKind = 'entity' | 'item' | 'location' | 'block_use' | 'blocks' | 'state' | 'damage' | 'damage_type'
  | 'distance' | 'effects' | 'range' | 'int' | 'dimension' | 'potion' | 'recipes' | 'loot_tables' | 'slots';
export const TRIGGERS: Record<string, CondField[]> = {
  player_killed_entity: [{ key: 'entity', kind: 'entity', common: true }, { key: 'killing_blow', kind: 'damage_type' }],
  consume_item: [{ key: 'item', kind: 'item', common: true }],
  item_used_on_block: [{ key: 'location', kind: 'block_use', common: true }],
  // … 58 entries, from the CONVERSION.md appendix
};
```

- **Source**: the CONVERSION.md appendix (already per trigger, spot-checked); a Vitest test reads every vanilla
  advancement of `.cache/reports/<v>/data/minecraft/advancement/` (when present) and fails if a criterion uses a key
  the table lacks. That replaces hand reading. `vanilla-mcdoc` is the alternative (A-Q6).
- `player` is implicit on every trigger: shown last, folded, as *Player conditions* (bare entity predicate).
- **Progressive disclosure**, three levels: (1) `common` fields open; (2) the other fields of the trigger behind
  *More conditions*; (3) inside a predicate editor, the frequent keys first (entity: type, flags, tag via `nbt`; item:
  `items`, `count`; location: block, biome, structure, dimension) and *Add condition* lists the rest, as misode adds
  optional fields on demand. A section's summary always says what is set.
- Widgets per `CondKind` live in `builtin/advancement/fields/` (`<script setup>`), rewritten from the 13
  `components/interface/*` editors, which already emit 26.x predicates. `block_use` keeps the `all_of`
  `location_check` + `match_tool` shape of `item_used_on_block.vue`; its test moves with it. Lists come from
  `lib/registry.ts` (`activeRegistries`), kept.
- **Raw** per criterion: a `{ }` toggle shows the conditions as JSON (an `McInput mono`), validated on blur; keys the
  form does not know are kept and shown as "raw" chips, never dropped (D3).

## 5. Generator and runtime

- `core/gen/advancement.ts` rewritten: per advancement `data/mapcraft-data/advancement/<id>.json` and
  `function/advancement/<id>/done.mcfunction`. Keeps `clean` and the entity-predicate wrapping (`gen:8-45`); writes
  `requirements` always (all → one group per criterion, any → one group), `icon: {id}`, `parent: mapcraft-data:<p>`,
  never `sends_telemetry_event`. Nothing is dropped silently: what the game would reject is a Problem (§5.1) and the
  generator skips only that file, with its descendants listed.
- `mapData.ts:19`: owned folders `['data/mapcraft-data/advancement', 'data/mapcraft-data/function/advancement']`.
- **Runtime**: none in `datapack/`. The flow generator writes the tags (§3.2).
- **Problems** (shown in the inspector and the flow Problems panel): unknown trigger for the map's version; criterion in
  no requirement group; display incomplete; `parent` cycle or missing; detector tested by `advancement.has`;
  `announce_to_chat` with game rule `show_advancement_messages` (present in the 26.3 `game_rule` registry,
  `.cache/reports/26.3/reports/registries.json`; its link to the chat message is *unverified*).

### 5.1 Tests

- Vitest: generator snapshot (one tab of 3, one detector); ids stable across rename and reparent; detector `done` has
  `revoke` first, progress has none; requirements all / any / custom; unknown keys kept; the trigger table vs vanilla
  advancements; schema refuses the old `{name, data}` shape, a cycle, a detector with display; flow nodes compile
  (`advancement.has` with and without criterion, `advancement.set` scopes); flow tag set includes every advancement.
- Boot (`scripts/boot-test.sh`, sample map): every generated advancement loads (no "Couldn't load advancement" in
  `server.log`); the sample map gets one tab and one detector.
- Functional (`tests/boot/mapcraft-tests`, no player online, a marker stands in as in `case/zone_*`): `case/adv_done`
  runs `function mapcraft-data:advancement/9/done` as a marker and checks the listening stub flow ran (the `revoke`
  line fails harmlessly on a non-player: *to confirm*, P4).
- In game, by hand (checklist in `TESTING.md`): eat a golden apple twice → the flow runs twice; tab appears on first
  grant; toast frame; `advancement.set` grant from a flow.

### 5.2 Probes before implementation

- **P1** `@s[advancements={mapcraft-data:9=true}]` parses (namespace with `-`, numeric path); the wiki examples omit
  the namespace.
- **P2** Position of the reward function (`at @s` needed or not).
- **P3** `advancement grant` by command runs `rewards.function` (the command page does not say).
- **P4** `advancement revoke @s …` as a marker in a function: error or silent no-op, and does the function continue.
- **P5** Revoking inside the reward function, then the same trigger in the same tick: fires again or not.

## 6. What gets deleted, and the implementation tasks

**Deleted** from `builtin/advancement/`: `components/graph/*`, `components/tab/**` (incl. the 56 criteria panels and
`criteria/main.vue`), `components/select/*`, `components/type/*` (number range moves to the kit if no `McRange` exists),
`lib/handleAdv.ts`, `lib/reduceJson.ts`, `lib/regMinecraft.ts`, `interfaces/*`, `model.ts`, `store.ts`, `CONVERSION.md`
(its appendix becomes `core/advancement/triggers.ts`; its 26.x shape rules become comments there). Rewritten:
`main.vue`, `lang/*`. `components/interface/*` are rewritten into `fields/` (§4.4), then deleted. The tests
`light.test.ts`, `numberRange.test.ts`, `item_used_on_block.test.ts` move with their widgets.

**Tasks** (→ = after; ∥ = can fan out):

1. Schema (`mapFile.ts`) + generator + tests + sample map + `gen-sample` + boot. First, alone.
2. ∥ with 1: `core/advancement/triggers.ts` + the vanilla coverage test.
3. → 1: flow nodes (`nodes/advancement.ts`, types, registry, check, `gen/flow.ts` tags, `uses.ts`) + tests + the
   functional boot case.
4. ∥ with 1–3: predicate widgets in `fields/`, fanned out by group: (a) entity + equipment + effects, (b) item +
   enchantments + slots, (c) location + block + fluid + light + block_use, (d) damage + damage_type + distance + range.
5. → 1: editor shell: list, create dialog, inspector sections 1, 2, 5, 6, 7, undo toast, `onRestore`.
6. → 2, 4, 5: criteria form (progressive disclosure, raw toggle) and requirements.
7. → 5: tab canvas (layout, frames, drag to reparent, toast preview).
8. → 3, 5: flow inspector *New detector…*; Problems wiring.
9. Last: en-US + fr-FR strings for everything above, delete the old files, docs site page, `project.md` lines on
   advancements (the user's file: proposed, not edited), in-game checklist.

## 7. Open questions

- **A-Q1 One builtin or two.** (a) One builtin, two groups (progress, detectors); (b) detectors only inside flows (the
  criterion stored in the event node's `with`: needs a nested-object field kind in the flow registry); (c) two
  builtins. **Default (a)**: the criteria form is the same, the flow node stays a plain id picker, and *New detector…*
  from a flow gives (b)'s comfort.
- **A-Q2 Tree editing.** (a) Game-like canvas with auto layout + drag to reparent, outline in the list; (b) outline
  only (`McTree`, drag in the list); (c) free graph with stored x/y (the game ignores them). **Default (a)**.
- **A-Q3 `rewards.function`.** (a) Dropped: flows react, `raw.file` covers hand-written functions; (b) kept as an
  optional user function called after the tag. **Default (a)**.
- **A-Q4 Raw JSON.** (a) Read-only JSON of the whole file + editable raw conditions per criterion; (b) also a full
  raw override per advancement; (c) none. **Default (a)**.
- **A-Q5 Criterion events.** (a) Not in the first slice; (b) a hidden twin advancement per criterion of a progress
  advancement, event `advancement.criterion`. **Default (a)**; a multi-step quest is a tab of single-criterion nodes.
- **A-Q6 Criteria schema source.** (a) Hand-written table from the CONVERSION appendix + vanilla coverage test;
  (b) generated from SpyglassMC `vanilla-mcdoc` (licence, size and 26.4 coverage *unverified*). **Default (a)**.
- **A-Q7 Vanilla tabs.** Adventure maps usually do not want *Minecraft*, *Nether*… tabs. (a) Out of scope; (b) a map
  setting that overrides the vanilla roots (method to probe: an override file the loader rejects vs a hidden root).
  **Default (a)** now, (b) as a follow-up.
- **A-Q8 Title and description.** (a) Plain text plus colour / bold / italic (today's model, written as a text
  component); (b) any text component (JSON in the yaml). **Default (a)**.
