---
title: "Cutscenes"
description: "Build camera paths, actors and events on a timeline"
---

Create and select a cutscene in the list on the left. The centre shows a top-down map and a timeline; the inspector on the right edits the selection. Drag the dividers to resize the panels. Changes are saved automatically.

## Camera and timeline

Add camera keys at the playhead with the camera row's **+** button or **K**. Select a key on the map or timeline to edit its time, position, rotation and transition in the inspector. Time is measured in seconds; the last camera key determines the duration. Drag a key to move it in time, snapping to a Minecraft tick (0.05 s). The transition on a key controls the move to the next key.

Enable **Cut** on a camera key to begin a new shot: the camera holds its previous key until that time, then jumps to the cut key. **Smooth path** curves the camera path within each shot.

Click or drag on the ruler to move the playhead. Use **Space** or the play button to preview the path, and **Delete** to remove a selected key, actor or event. Zoom with the − / + buttons or Ctrl + mouse wheel. The preview is in the editor. Undo and Redo are in the toolbar, with **Ctrl+Z** and **Ctrl+Shift+Z** or **Ctrl+Y**. **Play in game** and **Play from the playhead in game** save the map and ask the game to run the cutscene (from the playhead for the second) the next time the packs load: reload in game with the GUI Reload button or `/reload`. The request runs once, for the player set in the options, or for everyone in creative or spectator mode if none is set. The matching command is also copied to the clipboard.

To use your position from the game, select a key and choose **Take my in-game position** in the inspector. The next point sent from the cutscene tool replaces that key's position and rotation; **Esc** cancels. If no key is armed, the next in-game point adds a key at the playhead on the selected track.

## Actors

Add an actor from the **Actors** row, then select it to choose its entity type and add keys. Actor positions are at the entity's feet; camera positions are at eye height. Any entity type except a player can be used. Optional entity data must be an SNBT compound, such as {CustomName:'"Guard"'}.

By default an actor is present for the whole cutscene, shown by a dashed presence bar. Enable **Custom presence** to set a start and end time; “end” means the end of the cutscene. An actor appears no earlier than its first key and holds its last position until its presence ends. The inspector also controls AI, silence, invulnerability and gravity.

Actors must spawn in a loaded chunk. Keep them near the camera, within the viewers' view distance: an actor whose spawn chunk is unloaded is skipped.

### States

Under each actor on the timeline, a **States** row has a **+** button. A state is a time and an SNBT compound. At that tick the generated pack runs `data merge entity @s <data>` on the actor, from the cutscene camera, selecting the actor of that instance by its scores.

The data must be a `{…}` compound and must not set `Tags`, `Pos`, `Rotation` or `UUID`: they would remove the actor's tag or fight the per-tick teleport. The app refuses the file otherwise. A state outside the actor's presence (from/to) is skipped, with a comment line in the generated `each` function. **Preview from a time** (`play_from`) replays the earlier ticks, so the actor shows the last state at or before that time. Undo and redo cover states like any other edit.

| Use | Example state data | Tested |
| --- | --- | --- |
| Armor stand pose | `{Pose:{RightArm:[-90f,0f,0f]}}` | Yes, on a 26.3 server |
| Held item or armor | `{equipment:{mainhand:{id:"minecraft:bell",count:1}}}` | No |
| Mannequin pose | `{pose:"crouching"}` | No |
| Talking head | `{item:{id:"minecraft:paper",count:1,components:{"minecraft:item_model":"mymap:face/open"}}}` | No |

- **Armor stand pose**: values are in degrees for `Head`, `Body`, `LeftArm`, `RightArm`, `LeftLeg` and `RightLeg`. Give the actor `{ShowArms:1b}` in its data. The pose is applied on a server; whether the client shows it snapping or sliding is not checked yet. Expect a snap: one state is one jump.
- **Held item or armor**: the slots are `head`, `chest`, `legs`, `feet`, `mainhand`, `offhand`, `body` and `saddle`. It loads on the server in the sample map, but has not been tested in game yet.
- **Mannequin pose**: use it on a `minecraft:mannequin` actor. The poses are `standing`, `crouching`, `swimming`, `fall_flying` and `sleeping`.
- **Talking head**: use an `item_display` actor whose item uses your own model from your resource pack, with one state per mouth shape. Mapcraft ships no models; `mymap:face/open` is an item model definition in `assets/mymap/items/face/open.json` of your pack.

### Face

On an `item_display` actor, a **Face** row appears under **States**. Set the item in the actor's data first, for example `{item:{id:"minecraft:paper",count:1}}`. The face swaps the item's `minecraft:item_model` component with `data merge` at the right ticks. Click the row's name to edit the face; **+** adds a face key (a time and a model id) at the playhead. Faint "lips" bars show the dialogue lines this actor speaks.

- **Blink every**: seconds between blinks, 0 = off. A blink lasts 3 ticks with the closed-eyes model, with a small fixed jitter so it is not metronomic; it is the same at every generation. It needs the **Eyes** models (open, closed). There is no blink during a dialogue line, since one model is shown at a time.
- **Lips**: models for closed, open and wide. During each dialogue line whose **Speaking actor** is this actor, the mouth follows the letters of the text: `a` and `o` are wide, `e`, `i`, `u` and `y` are open, other letters and spaces are closed. The shapes are spread over the line's duration, at least 2 ticks each, then the mouth closes. Accents read as their base letter, so French and English behave the same. It reads as "talking", not as lip sync.
- **Face keys**: a key always wins over a blink or a lip shape on the same tick, and stays until the next change.

Mapcraft ships no face models. In your resource pack, make one item model definition per shape, `assets/<ns>/items/<path>.json`, of type `minecraft:model` pointing at your model, plus that model JSON and its texture. For `mymap:face/open`, `assets/mymap/items/face/open.json` is:

~~~json
{"model":{"type":"minecraft:model","model":"mymap:item/face/open"}}
~~~

The expected set is `closed`, `open` and `wide` for the mouth, and `eyes` and `eyes_closed` for the eyes; any ids work, these are the defaults the form proposes. The simplest setup is one model per shape covering the whole face: the eyes and mouth share one model at a time.

The server accepts the swap and keeps the item (boot test on 26.3). Not tested in game yet: how the swap looks (instant, no flicker) and how fast the lips read. On a rig actor (see Rigs below) the face works on its **Item** parts: each face entry picks a part. Eyes and mouth can be separate parts, so blinking continues during a line when they are on different parts.

### Rigs

A rig is a set of parts (blocks or items) that move together as one character, driven by bones. Click **Rigs** in the sequencer toolbar to open the dialog. On the left, the list of rigs: add, rename or delete one (a rig used by an actor cannot be deleted). On the right, a table of its **Parts**:

- **Id**: lowercase letters, digits and `_`.
- **Parent**: another part, or none. Children follow their parent.
- **Kind**: **Block** is a vanilla block (a `block_display`, no assets). **Item** is an item id plus an optional **Item model** from your resource pack (an `item_display`).
- **Pivot**, **Offset** and **Scale**: x y z, in blocks. Rig space has the feet at 0 0 0, facing +Z. At rest, a part's model lower corner sits at pivot + offset, with the given scale.

Renaming a part updates the actors that use it.

On an actor, pick the rig in the **Rig** select. The actor's entity is then replaced by an invisible `item_display` that carries the parts as passengers, so they follow its position and yaw.

Under the actor, a **Bones** row holds the keys. A bone key is a time, a part, **Rotation** rx / ry / rz in degrees (applied Z, then X, then Y, around the part's pivot; children follow their parent) and the way to the next key. The generator samples the bones every 4 ticks and lets the client interpolate between samples (`interpolation_duration` 4), so a part on a long chain moves on a chord between samples, not exactly on the arc. Only parts that move get a command. The 3D view shows each part as a box at the playhead.

The parts are removed with the actor: at the end of its presence, at the end of the cutscene, or on cleanup.

Block parts need no assets. Item parts with a model need your resource pack (`assets/<ns>/items/<path>.json`, as for faces). Mapcraft ships no rig models and does not import Blockbench files. The sample map has a block-only golem waving an arm.

Tested on a 26.3 server: the parts ride the actor and are removed with it. Seen in game (probe): the parts slide and turn with the root. Not tested in game yet: the bone interpolation timing (`start_interpolation`), how item parts line up (they use the `none` display mode) and the look of a waving arm.

## Events

Add an event under **Events** and select it to choose **Once** or **Every tick**. A repeated event runs from its start through its end, inclusive; its end can be “end”. Events after the last camera key do not run.

Each event runs either one inline command or an mcfunction file opened with **Open in editor**. Enter an inline command on one line without a leading slash. Commands and functions run as each viewer. The fixed **start**, **during** and **end** events use the same content choices: they run when a viewer starts, on every tick, and when that viewer leaves, respectively. Their timing is fixed and they cannot be deleted.

The editable files are `start.mcfunction`, `during.mcfunction`, `end.mcfunction` and `event/<id>.mcfunction` in the cutscene's map-data folder. They are preserved when the cutscene is regenerated. Deleting an event leaves its file on disk.

## Dialogue

Add a line under **Dialogue** to show text to the viewers. Drag its bar to move it, or its right edge to change its duration; both snap to a tick. In the inspector set an optional speaker (shown before the text, as `Name: text`), an optional **Speaking actor** (the actor whose lips move, see Face above), the text (line breaks become spaces), the start time, the duration and the display:

- **Action bar**: repeated on every tick for the duration.
- **Title**: the speaker is the title and the text is the subtitle, shown for the duration (with a 0.25 s fade in and out).
- **Chat**: one chat message at the start time.

Quotes and backslashes in the text are escaped for you. Lines after the last camera key are not shown.

## Sounds

Add a sound under **Sounds** to play it at a given time; its marker is a single point on the timeline, with no duration. Drag it to move it, snapped to a tick. In the inspector set the sound event (for example `minecraft:entity.villager.ambient`; ids from the map's resource pack work too), the time, the source (the volume slider category), the volume and the pitch (0.5 to 2).

- **Camera**: each viewer hears the sound at their own position.
- **An actor**: the sound comes from that actor's position at that moment. If the actor is not present at that tick (it has not appeared yet, or has left), the sound is skipped.

Sounds after the last camera key are not played.

## 3D view

Choose **3D view** above the map to see the world, camera path, actor paths and keys. Select a key or actor in the view to edit it. Drag to orbit, right-drag or Shift-drag to pan, and scroll to zoom. Click the view and use W/A/S/D to move horizontally and Q/E to move vertically. Choose **2D view** to return to the map.

You can also edit keys in the 3D view. Drag a camera or actor key to move it horizontally at its height; hold **Alt** while dragging to change its height instead. Double-click the terrain to add a key at the playhead to the selected track (the camera, or the selected actor): actor keys stand on the block, camera keys sit at eye height above it. To frame a shot, select a camera key, move the view, then choose **Key from view** to store the view position and angle in that key.

Use **Camera view** to look through the cutscene camera at the playhead; moving the view exits camera preview. The 3D view reads the Overworld from saved region files. If the world has changed, save it in Minecraft (in single player, open the pause menu with **Esc**) and choose **Refresh** in the editor.

## Relief

Enable **Relief** above the map to show the surface read from the world's region files. It covers 48 blocks on each side of the camera and actor paths, however long they are, and currently uses the Overworld. The file on disk can lag behind the running game: in single player, open the pause menu with **Esc** to save, then use **Refresh** in the editor.

## Editing keys in game

With editing on in game, each camera key shows a label (number and time). Right-click a label to open a dialog: **Delete this point**, **Move it to my position** (your eyes and rotation), **Teleport me to it**, or **Preview from it** (plays the cutscene from that key's time). Delete and move are written to the map by the app; reload in game (GUI Reload button or `/reload`) to see them. If the key changed in the app since the overlay was drawn, the app refuses the edit.

## End and playback

In the cutscene options, choose whether a viewer returns to their original position, stays at the last camera position, or moves to a specified position. A specified end position is at the player's feet.

Run the play function as each player who should watch, replacing the id:

~~~mcfunction
execute as @a[distance=..10] run function mapcraft:cutscene/play {id:1}
~~~

To start at a given tick instead of the beginning, use play_from. The camera and the actors are at that frame at once, actors whose presence ended before it do not appear, events before it are skipped, and events that span it start immediately. A negative tick is 0, and a tick past the end ends the playback at once. Each call has its own camera, so players do not share it:

~~~mcfunction
execute as @a[distance=..10] run function mapcraft:cutscene/play_from {id:1,t:100}
~~~

Players who start the same cutscene on the same tick share a camera. They spectate during playback and their previous game mode is restored when they leave. Run the following function as a viewer to stop the cutscene for that player. When no one else watches that playback, it ends at once, with its camera and actors:

~~~mcfunction
function mapcraft:cutscene/stop
~~~
