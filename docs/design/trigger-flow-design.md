# Zones and flows: design (step 1)

Branch `v3`, 2026-12-10. Request: rethink the `trigger` builtin. Outcome of the discussion:

- `trigger` becomes **Zones**: geometry only (boxes in the world) and the events *enter / exit / inside*.
- A new builtin, **Flows**, holds the map logic as small n8n-like graphs: one event node, then conditions and
  actions that call what the other modules made (cutscenes, sounds, zones…).
- Every module **declares its own nodes**; Flows knows none of them by name.

No app code here: this document, then the mockups in `docs/design/trigger-mockups/` (open `index.html`).

Read with: `.agents/skills/mapcraft-dev/project.md`, `docs/design/sound-module-design.md` (sound areas, §5.3).

## Decisions (the user, 2026-12-10)

- **Z-D1** Zones fire for **players by default**. A zone may also track entities from an explicit **list** (types,
  optional tag); an empty type list means "every entity" and shows a warning. Entity events are their own family
  (*an entity enters / leaves*), with `@s` = the entity (§2.4).
- **Z-D2** Events without a zone (timer, cutscene start/end, map load, player join) are in the **first** flow slice.
- **Z-D3** **No migration and no version bump**: `mapcraft.yaml` stays `version: 2`; `triggers` is replaced by `zones`
  and `flows`. An old file with `triggers` is refused by the strict schema; the user resets the test map by hand.
- **Z-D4** The flow editor is the **graph** straight away, on **Vue Flow** (`@vue-flow/core`, MIT). No list view.
- **Z-D5** The zones editor reuses the cutscene world view (2D relief + 3D), **extracted into shared components**
  that the cutscene editor uses too.
- **Z-D6** Builtins are named `zone` (route `/zone`, the old `trigger`) and `flow` (route `/flow`).

## 0. What exists (HEAD `b1b16b7`)

- **Data** (`core/mapFile.ts:175`): `triggers[{id, name, onlyOnce, x1..z2}]`, one box each.
- **Generator** (`core/gen/trigger.ts`): per trigger, `detect` (box test, writes the id into `MC_Trigger`), a
  user-edited `execute.mcfunction`, and for `onlyOnce` a per-player tag `Trigger<id>`. Editor overlay: box edges, a label,
  a dialog (once on/off, edit zone, teleport, delete).
- **Runtime** (`datapack/.../built_in/trigger/main`): every tick, every player runs every `detect`; `execute` fires when
  `MC_Trigger` differs from `MC_LastTrigger`.
- **Sound areas** (`sounds.areas[].trigger`) reuse trigger boxes and test them again every 10 ticks.

Defects this design removes:

| # | Defect | Cause |
|---|---|---|
| D1 | Overlapping triggers: only the highest id fires | one score holds one id |
| D2 | "Repeatable" does not fire again on re-entry | `MC_Trigger` is never reset when leaving |
| D3 | No exit, no "while inside" | only the change of id is seen |
| D4 | "Once" is per player only; no cooldown, no on/off | a tag per player is the only state |
| D5 | The only action is a hand-written function | no link to cutscenes, sounds, other triggers |
| D6 | Every zone is tested for every player every tick | no distance pre-filter |
| D7 | Boxes are tested twice (triggers, sound areas) | two systems on the same geometry |

## 1. What the tools of the trade do

| Tool | Model | Taken here |
|---|---|---|
| Source / Hammer ([I/O](https://developer.valvesoftware.com/wiki/Inputs_and_outputs), [trigger_multiple](https://developer.valvesoftware.com/wiki/Trigger_multiple_(Source_2))) | A volume fires outputs `OnStartTouch` / `OnEndTouch` / `OnTrigger` into inputs of named entities, with a delay; filter entity; `Wait` (−1 = once); Enable/Disable; `!activator` | events enter/exit, the **activator** as context, delays, enable/disable, a filter |
| Warcraft III / StarCraft II ([trigger basics](https://world-editor-tutorials.thehelper.net/triggers.php)) | **Regions** (geometry) apart from **Triggers** (Event → Conditions → Actions); triggers on/off; a trigger runs another | the zone / flow split; events that are not zones |
| RPG Maker ([event settings](https://rpgmakerofficial.com/product/MZ_help-en/01_09_03.html)) | Event pages gated by switches and self switches; the highest valid page wins | **flags** for the map's progression; the "pages" reading of a zone (§6.2) |
| Unity, Godot, ZonePlus ([Catlike Coding](https://catlikecoding.com/unity/tutorials/movement/reactive-environment/), [Area3D](https://docs.godotengine.org/en/stable/classes/class_area3d.html), [ZonePlus](https://1foreverhd.github.io/ZonePlus/method/)) | A reusable zone component with `onEnter` / `onExit` / `onStay` wired in the inspector; first-enter / last-exit; centre vs whole-body detection; the set of zones a body is in | per (player, zone) state; a detection mode; strict enter/exit alternation |
| n8n | A workflow = one trigger node, then nodes left to right, IF branches, a Wait node | the editor and the "one event per flow" rule |
| Minecraft community ([areas](https://minecraftcommands.github.io/wiki/questions/areas.html), [run once](https://minecraftcommands.github.io/wiki/questions/runonce.html), [MarkerPack](https://github.com/benazarenko/MarkerPack)) | score state machine; `location` advancements (checked once per second); markers + `distance` | tick test with a `distance` pre-filter; advancements rejected (up to 1 s late) |

## 2. Zones (the `trigger` builtin, renamed)

### 2.1 Data

```yaml
zones:
  - id: 3
    name: Seuil du phare
    boxes:                          # one or more boxes: an L-shaped room is one zone
      - { x1: 120, y1: 64, z1: -40, x2: 131, y2: 72, z2: -31 }
    detect: body                    # body = the hitbox touches a box (today's dx test); feet = the position is inside
    enabled: true                   # state at map start; a flow can switch it
```

The id stays stable (flows, sound areas and the in-game overlay use it). `name` is free text.

### 2.2 Runtime: one state per (player, zone)

Tag `mc.z.<id>` = the player is inside zone `<id>`. Each tick, for each player:

```mcfunction
# zone/3/test (called only when the player is near, or was inside)
execute if entity @s[x=120,y=64,z=-40,dx=11,dy=8,dz=9] run tag @s add mc.zn
execute if entity @s[tag=mc.zn,tag=!mc.z.3] run function mapcraft-data:zone/3/enter
execute if entity @s[tag=!mc.zn,tag=mc.z.3] run function mapcraft-data:zone/3/exit
execute if entity @s[tag=mc.zn,tag=mc.z.3] run function #mapcraft-data:on/zone/3/inside
tag @s remove mc.zn
```

- `enter` = `tag @s add mc.z.3` then `function #mapcraft-data:on/zone/3/enter`; `exit` the reverse.
- **Pre-filter** (D6): `zone/tick` runs `execute positioned <centre> if entity @s[distance=..<radius>] run function …/test`
  plus `execute if entity @s[tag=mc.z.3] run …/test` so an exit is never missed after a teleport. Radius = half the
  diagonal of the zone's bounding box.
- Overlaps (D1), re-entry (D2), exit (D3) follow from the per-zone tag.
- `inside` runs every tick while inside; a flow that only needs "every second" adds a *Throttle* on its event node.
- A disabled zone is skipped; disabling it while players are inside fires `exit` for them (Unity's "last exit": enter and
  exit always alternate).
- Death and respawn: the tag stays, so `exit` fires at the respawn point if it is outside. Logout: the tag stays; on
  login the next test fixes it.
- `MC_Trigger`, `MC_LastTrigger`, `MC_SaveTrigger` and the `Trigger<id>` tags are removed.

### 2.3 Sound areas

`sounds.areas[].trigger` becomes `zone`. `sound/areas` stops testing boxes and reads the tags `mc.z.<id>` (D7); the
priority rule stays.

### 2.4 Actors (Q1, not in the first slice)

`actors: players | entities`, with an entity selector filter (`type=`, `tag=`). Entities get the same tag mechanism,
through `execute as @e[<filter>]`, with the same pre-filter.

### 2.5 Editing

- **App**: a list of zones, the 2D relief of the cutscene editor (`TopView.vue`) with the boxes drawn on it, an
  inspector (name, boxes, detection, enabled, *Used by*, *Events*). See `trigger-mockups/zones.html`.
- **In game**: the overlay stays (edges, label, dialog). The label shows the flow count; the dialog gains *Open in
  Mapcraft*, *Add a box* and *Enabled*. The existing `/trigger` shell commands become `/zone …`.

## 3. Flows (new builtin `flow`)

### 3.1 Model

A **flow** is a graph with exactly **one event node** (n8n's trigger node), then **condition** and **action** nodes
joined by links. No cycles. When the event fires, the flow runs from the event node along the links.

```yaml
flows:
  - id: 7
    name: Arrivée au phare
    enabled: true
    nodes:
      - { id: 1, type: zone.enter, x: 40, y: 120, with: { zone: 3, limit: once_player } }
      - { id: 2, type: flag.test, x: 260, y: 120, with: { flag: phare_ouvert, op: eq, value: 0 } }
      - { id: 3, type: cutscene.play, x: 480, y: 60, with: { cutscene: 2, who: activator } }
      - { id: 4, type: flag.set, x: 700, y: 60, with: { flag: phare_ouvert, value: 1 } }
      - { id: 5, type: chat.title, x: 480, y: 200, with: { who: activator, text: "La porte est fermée." } }
    links:
      - { from: 1, to: 2 }
      - { from: 2, port: yes, to: 3 }
      - { from: 3, to: 4 }
      - { from: 2, port: no, to: 5 }
flags:
  - { name: phare_ouvert, scope: map, initial: 0 }   # map: one value; player: one value per player
```

`x`, `y` are editor positions only. When a port has several links, they run top to bottom (by `y`), as n8n does.

### 3.2 Context: who is `@s`

Every flow runs with a **context**: the **activator** (Source's `!activator`) and a position.

| Event family | Activator | Position |
|---|---|---|
| zone, cutscene, player events | the player | the player |
| map load, timer, flag changed (map scope) | none (the server) | world spawn |

Actions that target players have a `who` field: **activator** (only offered when the event has one), **all players**,
**players in zone X**, **selector** (raw). A flow with no activator cannot use activator actions: the editor refuses the
link and lists it in Problems.

### 3.3 Node catalogue (first slice)

**Events** (one per flow). Every event node has `limit`: *each time* · *once per player* · *once per map* ·
*cooldown N s*, and `throttle` for `inside`.

| Module | Event | Activator |
|---|---|---|
| zone | enters zone · leaves zone · is inside zone | player |
| cutscene | cutscene starts · ends · reaches event *E* | player (viewer) |
| map | map loaded · every N s · player joins · player respawns | none / player |
| flow | flag changed · called by another flow | inherits |

**Conditions** (a *yes* and a *no* port): flag compare · player has tag · player score compare · player holds item ·
player in zone · game mode · random chance · raw `execute if …` text.

**Actions** (one *next* port):

| Module | Actions |
|---|---|
| cutscene | play · play from t · stop |
| sound | play to player · emit at a point · say a voice line · stop · switch music list (now / at end) |
| zone | enable · disable |
| flow | set / add to a flag · call a flow · enable / disable a flow |
| player | teleport · title / actionbar / chat · give item · effect · game mode · tag add / remove |
| raw | commands (inline text) · **function file** (a user-edited `.mcfunction`, never overwritten) |

**Control**: **Wait** (N ticks or seconds), **Sequence** (fan out in a fixed order). No loop node in the first slice.

### 3.4 Flags

A flag is a named integer (0 by default), so it can count ("3 keys found").
- `scope: map` → fake player `#<name>` in objective `MC_Flag`.
- `scope: player` → objective `mcf.<name>` (one per flag).
- *Flag changed* events are fired by the `flag.set` / `flag.add` actions only; a change made by hand-written commands
  is not seen (stated in the node's help).

Flags give the RPG Maker "pages" behaviour without a state-machine editor: a condition on `quete_2` picks the branch.

## 4. The node registry (how modules plug in)

Each builtin exports node definitions; Flows only reads the registry.

```ts
interface NodeDef {
  type: string;                      // 'cutscene.play'
  module: string;                    // palette group and colour (kind colour of the module)
  kind: 'event' | 'condition' | 'action';
  activator?: 'player' | 'none';     // events: what they provide; actions: 'player' = needs one
  fields: FieldDef[];                // inspector form (picker of cutscenes, sounds, zones… from mapcraft.yaml)
  summary(w): string;                // one line shown on the node ("Cinématique · Ouverture du phare")
  compile(w, ctx): string[];         // mcfunction lines; ctx gives next(), yes(), no(), who(…)
  check?(w, map): string | undefined;// Problems: a missing cutscene, a deleted zone…
}
```

**Events are function tags.** A module that owns an event always generates the tag file and calls it:

- zone: `function #mapcraft-data:on/zone/<id>/enter` (§2.2);
- cutscene: its `on_start` / `on_end` / event functions add `function #mapcraft-data:on/cutscene/<id>/end`…;
- map: `#minecraft:load` → `#mapcraft-data:on/load`.

The flow generator writes each flow's entry function into the matching tag's `values`. Consequences: the owning module
does not know flows exist; the user's own data packs can hook the same tags; an empty tag must still be written, since a
`function #tag` naming an unknown tag fails to load (**probe** in step 3).

## 5. Compiling a flow

One folder per flow: `data/mapcraft-data/function/flow/<id>/`.

| Node | Generated |
|---|---|
| event | `entry.mcfunction`: the `limit` guard, then `function …/n<next>` |
| action | `n<k>.mcfunction`: its lines, then the next nodes |
| condition | `n<k>.mcfunction`: `execute if <test> run function …/n<yes>` / `execute unless <test> run function …/n<no>`. The test is stored first (`execute store success score #c<k> MC_Flow if …`) so an action in the *yes* branch cannot change which branch runs next |
| wait | see below |

**Limit guards**: once per player = tag `mc.f.<id>`; once per map = `#f<id> MC_Flow`; cooldown = per-player game time
in `MC_FlowCd` (one objective per flow with a cooldown: `mc.fc.<id>`).

**Wait** (the hard part): `schedule` runs as the server and loses the activator. With an activator:

```mcfunction
# n<k>.mcfunction (wait 60 t)
execute store result score @s mc.w.<flow>.<k> run time query gametime
scoreboard players add @s mc.w.<flow>.<k> 60
tag @s add mc.w.<flow>.<k>
schedule function mapcraft-data:flow/<flow>/n<k>_resume 60t append
# n<k>_resume.mcfunction
execute store result score #now MC_Calc run time query gametime
execute as @a[tag=mc.w.<flow>.<k>] if score @s mc.w.<flow>.<k> <= #now MC_Calc at @s run function mapcraft-data:flow/<flow>/n<k>_go
# n<k>_go.mcfunction: tag @s remove …, then the next nodes
```

Each scheduled call resumes exactly the players whose time has come, so two players waiting on the same node at
different times both resume on time, with no per-tick cost. A player who logs out while waiting resumes at the next
resume call after login, or is dropped (decided in step 3). Without an activator: plain `schedule … append`.

**Raw function file**: `flow/<id>/user/<node>.mcfunction`, created once, never overwritten (today's `execute.mcfunction`
rule).

## 6. The editors

### 6.1 Zones (`trigger-mockups/zones.html`)

List left (name, id, box count, flow count), the 2D relief centre with the boxes (drag to move, handles to resize,
Y range in the inspector), inspector right: *Zone* (name, detection, enabled), *Boxes* (coordinates, *Pick in game*),
*Events* (enter / exit / inside, each with its flows and a *New flow* button), *Used by* (flows, sound areas).

### 6.2 Flows, graph (`trigger-mockups/flux.html`)

n8n layout: flow list left, canvas centre (pan, zoom, drag nodes, drag from a port to link, a port's menu adds the
next node), node palette, inspector right (the node's fields; pickers list the map's cutscenes, sounds, zones, flags).
Nodes are coloured by module. A *Problems* panel at the bottom. Library candidate: Vue Flow (MIT); else a canvas of
our own on SVG, as `Timeline.vue` already does for cutscenes.

A zone can also be read as **pages**: the zone inspector lists the flows on its events, ordered, like RPG Maker
event pages. No separate data.

### 6.3 Flows, list (same page, *List* toggle)

The same flow as steps from top to bottom (Zapier-like): the event, then each node, branches indented under *Yes* /
*No*. Same data, so the list can ship first and the graph after (Q3).

### 6.4 Debugging

- **Trace in game**: a toggle in the editor data pack; each node then sends `tellraw` to players tagged
  `mapcraft.editing`: `flow 7 › n3 cinématique 2 (Steve)`.
- **Problems**: a node names a missing thing; an activator action after an event without one; a zone with no flow and no
  sound area; a disabled flow still called by another; a flow without an event.

## 7. `mapcraft.yaml` (Z-D3: still version 2, no migration)

- `triggers` is removed; `zones`, `flows` and `flags` are added.
- `sounds.areas[].trigger` → `zone`.
- `function/trigger/` in `mapcraft-data` is no longer generated; the generator's owned folders become `function/zone`
  and `function/flow` (`mapData.ts`). Old hand-written `trigger/<id>/execute.mcfunction` files are not read.
- To update with the schema: `tests/sample-map/mapcraft.yaml`, `scripts/gen-sample.ts`, the boot fixtures that create
  triggers (`tests/boot/mapcraft-tests/.../case/trigger_*.mcfunction`), the `/trigger` shell, the docs site page.

## 8. Slices

1. **Zones runtime and data**: `zones` in the v2 schema, tags `mc.z.*`, pre-filter, sound areas on tags, zones editor
   (list + relief + inspector), overlay update.
2. **Flows core**: registry, compiler (event, condition, action, limits), flags, every event family of §3.3 (Z-D2),
   Problems, trace.
3. **Wait** node and the probes (empty function tags, waits across logout).
4. **Graph editor**.
5. Entities as actors (Q1), more events (item used, mob killed via advancements).

## 9. Probes to run before step 3

- `function #ns:tag` with an empty tag loads; with a missing tag the function fails to load.
- Two `schedule … append` calls to the same function 1 t apart both run.
- `execute if entity @s[dx=…]` on the player hitbox matches today's behaviour at the edges (`body`); `feet` uses
  `x..` ranges through a predicate `location_check` or `positioned` + `distance=..0.5`: pick the cheaper.
- Cost: 60 zones × 20 players, with and without the pre-filter (`/tick query`).
