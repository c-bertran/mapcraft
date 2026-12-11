---
title: "Flows"
description: "Build the logic of your map as small graphs: an event, conditions, actions"
---

> A flow is a small graph: one event, then conditions and actions that call what your other editors made. Mapcraft compiles it to functions.

A flow has **one event node**, then **condition** and **action** nodes joined by links. A flow cannot loop. When the event
fires, the flow runs from the event along the links; where a node has several links on one port they run top to bottom, as drawn.

The editor shows the flow list, the graph (pan, zoom, drag nodes, drag from a port to link), a palette of nodes by module
and an inspector for the selected node. Pickers list your cutscenes, sounds, zones and flags. A flow can be enabled or
disabled, and the **Problems** panel lists what is wrong.

## Who is `@s`

Every event has an **activator**: the player (or entity) that caused it. Actions that target someone have a **Who** field:

- **Activator** (only when the event has one),
- **All players**, **Nearest player**,
- **Players in zone** *X*,
- **Selector**: a Minecraft selector you type.

Events without an activator (map loaded, timer, a map flag changed) run as the server: an action aimed at the activator is
refused in Problems.

## Event limits

Every event node has a **limit**:

- **Each time**,
- **Once per player**,
- **Once per map**,
- **Cooldown** of N seconds (per player when there is an activator, else for the map).

*Zone inside* also takes **every N seconds** to slow the flow down.

## Events

| Module | Event | Activator |
|---|---|---|
| Zone | enters, leaves, is inside | player |
| Zone | first player in (*occupied*), last player out (*empty*) | the player who came in or went out |
| Zone | entity enters, entity leaves (the zone must track entities) | entity |
| Cutscene | starts, reaches one of its events (at the event's start time), ends | player (each viewer) |
| Map | map loaded, every N seconds, player joins, player respawns (alive again after a death) | none, none, player, player |
| Flow | flag changed | none for a map flag, the player for a player flag |
| Flow | called by another flow | player |

## Conditions

Each condition has a **yes** and a **no** port.

| Module | Condition |
|---|---|
| Flow | flag compared to a value (=, ≠, <, ≤, >, ≥); random chance (percent) |
| Zone | the player is in a zone; number of tracked entities in a zone compared to a value |
| Player | has a tag; score of an objective compared to a value; holds an item (main or off hand); game mode |
| Raw | a `execute if …` test you type |

The test is evaluated once, so an action in the *yes* branch cannot change which branch runs.

## Actions

| Module | Actions |
|---|---|
| Cutscene | play (who), stop (who) |
| Sound | play to a player, emit at a point, say a voice line, stop all, music (queue after the track, or play now) |
| Zone | enable or disable a zone |
| Player | teleport, title / subtitle / actionbar / chat text, give item, effect, game mode, add or remove a tag |
| Flow | set, add to or remove from a flag; call a flow; enable or disable a flow; **Wait** |
| Raw | commands (one per line); function file |

### Wait

**Wait** pauses the branch for N ticks. With an activator, each player resumes on their own time: two players
reaching the node at different moments both continue on time. A player who rejoins the map drops their pending waits.

### Function file

The **function file** node calls a `.mcfunction` you write by hand, at `flow/<id>/user/n<node>.mcfunction`. Mapcraft creates it
once with a comment and never overwrites it.

## Flags

A flag is a named integer (letters a-z, digits, `_`, up to 32), with an **initial value**:

- **Map**: one value for the whole map (score `#<name>` in `MC_Flag`).
- **Player**: one value per player (objective `mcf.<name>`).

A reload keeps progress: the initial value of a map flag, and the enabled at start of a zone or a flow, are applied
again only after you change them in the editor (a player flag starts at its initial value for a player who has none yet). The **flag changed** event fires only
from the flag action of a flow: commands you write yourself are not seen. Use `function #mapcraft-data:on/flag/<name>`
in your own function to fire it by hand.

## Problems

Flows are checked as you edit. Errors: a node names a missing zone, cutscene, sound, music, flag or flow; an action needs an
activator the event does not give; an entity event on a zone that does not track entities. Warnings: a flow without an
event; a node no link reaches; a zone with an empty entity list; an enabled flow that calls a disabled one.

## Debugging in game

Run `/function mapcraft:debug/on` to write in the chat what zones and flows do: a player entering or leaving a zone, a
flow that runs (or why it is skipped: disabled, already ran, cooldown), each node, and the branch a condition takes.
Half a second later it checks that the Mapcraft tick runs, then lists the zones and flows of the map with their state.
`/function mapcraft:debug/off` stops it. While off, each traced line costs one score test.

If it says the tick does not run, the game failed to load the `minecraft:tick` tag (one missing function is enough to
drop the whole tag): look for `Couldn't load tag minecraft:tick` in the game log, then `/reload`.

## Generated data

Each flow `<id>` is `mapcraft-data:flow/<id>/`: `entry` (off switch, throttle, limit, then the flow) and one `n<k>`
per node. Limits use the tag `mc.f.<id>` and the objectives `MC_Flow`, `mc.fc.<id>` (cooldown). A flow listens to its event by
adding its `entry` to the function tag of that event, such as `#mapcraft-data:on/zone/3/enter`, `on/load`, `on/join`,
`on/timer/<n>` or `on/cutscene/<id>/end`. Your own data packs can hook the same tags.
