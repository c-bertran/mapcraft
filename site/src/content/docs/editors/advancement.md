---
title: "Advancements"
description: "Build advancement tabs the player sees, and detectors that turn game events into flow events"
---

> An advancement is a goal in the game's `L` screen. Mapcraft edits two kinds: **tabs** the player sees, and hidden
> **detectors** that turn any vanilla event into something a [flow](/editors/flows/) can react to.

## The list

The left list has two groups. **Tabs** show each tab as a tree (frame icon, title, `#id`). **Detectors** are flat: the
event, the `#id` and the number of flows that listen. Search by name or number. **New** creates a *Tab* or a *Detector*.

Deleting an advancement that has others below it asks: delete the branch, or lift the children to its parent. Every
delete shows an *Undo* toast. Everything is saved as you edit: there is no Save button.

## Tabs and the canvas

A tab is a root advancement (no parent) and everything below it. Select any advancement of a tab and the centre shows the
tab as the game draws it: its background, the task / goal / challenge frames, the icons and the connecting lines.

- Click a node to select it. **Add child** adds an advancement under the selected one.
- **Drag a node onto another** to make it a child of that node. Drop it onto another tab's node to move it there.
  A drop that would create a loop is refused.
- **Toast preview** shows the toast with the colour of the frame.

The position of a node is computed, never stored: reparenting is only a change of *Parent* (also in the inspector).
A tab appears in the game only once the player has been granted one of its advancements.

## Advancement, display and rewards

- **Advancement**: name (for you; it is also the default title), kind, parent, number.
- **Display**: icon, title and description (text, colour, bold, italic, underlined, strikethrough, obfuscated, with a
  live preview), frame, toast, chat message, hidden until done, and the background of the tab (root only).
- **Rewards**: experience, recipes, loot tables, and an optional **function** called after the event. To react to an
  advancement, [flows](/editors/flows/) are recommended; the function is there to keep the vanilla model readable.

## Detectors

A detector is an advancement with no display and no parent. When it completes it is **revoked at once**, so it fires
again at the next matching event. Pick one of the 58 vanilla triggers when you create it (*a player eats*, *kills an
entity*, *changes dimension*, *uses an item on a block*…), fill in its conditions, then listen to it from a flow with the
event **An advancement is done**.

Some triggers (*inventory changes*, *at a location*, *every tick*, *enters a block*, *effects change*) are "state"
triggers: they fire on every matching change, often. Give the flow a limit (once per player, or a cooldown).

From the flow editor, the `advancement` field offers **New detector…** and **Open in the advancement editor**. The
advancement editor offers **New flow** the same way.

## Criteria

An advancement needs at least one criterion. Each has a name (`a-z`, `0-9`, `_`, unique in the advancement) and a
trigger. The form below is built from the trigger:

- the usual conditions are open;
- **More conditions** lists the others, and **Player conditions** the predicate on the player;
- **Raw JSON** shows the conditions as JSON. Edit it and leave the field to apply it. What the form does not know is kept
  as is and shown as a chip, never dropped.

## Requirements

With two criteria or more: **All** (every criterion), **Any** (one is enough) or **Custom** groups, read as
*(a or b) and c*: a group is met when one of its criteria is, the advancement when every group is. A criterion in no
group is reported as a problem.

## Flows

The module adds three nodes to the [flow editor](/editors/flows/):

| Node | Kind | Does |
|---|---|---|
| **An advancement is done** | event | Fires when the player completes the advancement (a detector: each time it matches). |
| **The player has an advancement** | condition | True if the player has it, or only one of its criteria. A detector is revoked at once, so this is always false for it. |
| **Grant or revoke an advancement** | action | `advancement grant` or `revoke`, with a scope: only this one, from, until, or through. |

## Hide the vanilla tabs

*Hide vanilla tabs* in the list header removes the Minecraft, Nether, End, Adventure and Husbandry tabs from the map.
Reload the world to see it.

While the tabs are hidden, the game no longer knows the vanilla advancements and drops the players' progress on them.
Turning the option off does not give it back: each tab only shows again once its root advancement is earned again
(a crafting table for *Minecraft*, entering the Nether for *Nether*, and so on). To test, use
`/advancement grant @s only minecraft:story/root`.

## Generated files

Each advancement is `mapcraft-data:<id>` (`data/mapcraft-data/advancement/<id>.json`). The id is stable: renaming,
reparenting or moving to another tab keeps it, so players keep their progress and your selectors keep working.
Each one also gets a function `mapcraft-data:advancement/<id>/done` that calls the tag
`#mapcraft-data:on/advancement/<id>/done`, which the flows listen to. The inspector lists the generated JSON and the
problems that stop a file from being generated (unknown trigger, a criterion in no group, a parent that does not exist).
