---
title: "Zones"
description: "Draw boxes in the world and react when a player enters, leaves or stays inside"
---

> A zone is one or more boxes in your world. Mapcraft watches who is inside and fires the events *enter*, *exit* and *inside*.

A zone does nothing by itself. Its events are used by [Flows](/editors/flows/) (play a cutscene, set a flag…), by the
music areas of the [Sound](/editors/sound/) editor, or by your own functions.

## A zone

- **Boxes**: one or more. An L-shaped room is one zone made of two boxes. Each box has two corners (X Y Z), both included.
- **Detection**: *Body* fires when the player's hitbox touches a box. *Feet* fires when the block under the player's feet
  is in a box.
- **Enabled at start**: a disabled zone fires nothing. A flow can enable or disable it later. Disabling a zone makes the
  players inside leave it, so *enter* and *exit* always alternate.
- **Entities**: players are always tracked. Tick **Also track entities** to give the same events to mobs and items (see below).

Zones overlap freely: each (player, zone) pair has its own state.

## Events

| Event | Fires |
|---|---|
| **enter** | once, when a player goes from outside to inside |
| **exit** | once, when a player goes from inside to outside (also after a teleport, a death, or when the zone is disabled) |
| **occupied** | when the first player comes in (nobody alive was inside), just before its *enter* |
| **empty** | when the last player goes out, just after its *exit* |
| **inside** | every tick while a player is inside |
| **entity enters** / **entity leaves** | same for a tracked entity (only on a zone that tracks entities) |

For player events, `@s` is the player. For entity events, `@s` is the entity.

## Entity tracking

The **Entity types** list picks which entities fire the events (`minecraft:zombie`, `minecraft:item`…). The optional
**Tag** keeps only entities carrying it.

An **empty list means every entity** except the technical ones (markers, displays, interactions, area effect clouds,
players, cutscene actors). Mapcraft shows a warning: every such entity is tested each tick, items and arrows included.
Prefer a list of types.

## The editor

- **List** on the left: search by name or number, create or delete a zone (with undo).
- **View** in the centre: the 2D relief with the boxes drawn on it (click to select, drag to move, square at the corner to
  resize), or the 3D view: drag a corner square to resize a box (Alt: its height), drag the disc under it to move it
  (Alt: up or down), double-click the ground for a new zone.
- **Inspector** on the right: name, detection, enabled at start, boxes (corners, size, add / delete), entities, and
  **Used by** (the sound areas that follow the zone).

## In game

With the Mapcraft editor pack, the boxes are drawn in the world around you (blue when enabled, gold when disabled),
with a label: name, number and state. Click the label to open a dialog:

*Enable*, *Disable*, *Edit box 1*, *Add a box*, *Teleport inside*, *Open in Mapcraft*, *Delete zone*.

The app writes these edits to the map; reload in game (GUI Reload button or `/reload`) to see them.

## Generated data

For a zone `<id>`, in `mapcraft-data`:

- `function/zone/<id>/` holds `test`, `enter`, `exit`, `enable`, `disable` (and `track`, `entity_enter`, `entity_exit` with entity tracking). `zone/tick` runs the tests for every player; a zone far from a player is skipped.
- A player inside carries the tag `mc.z.<id>`; a tracked entity inside carries `mc.ze.<id>`.
- The scoreboard `MC_Zone` keeps the state of disabled zones (`#off<id>`).


To hook a function of your own, add it to the tag file in your data pack:

```json
// data/mapcraft-data/tags/function/on/zone/3/enter.json
{ "values": ["mymap:hello"] }
```

The tags are `#mapcraft-data:on/zone/<id>/enter`, `…/exit`, `…/occupied`, `…/empty`, `…/inside`, and `…/entity_enter`, `…/entity_exit` for a
tracking zone. The function runs as the player (or entity) at its position. Mapcraft writes these tag files itself at each
generation, so put your hook in your own data pack (with `"replace": false`, the default).
