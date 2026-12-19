# Testing Mapcraft, step by step

About an hour and a half. Write each problem in the **Bugs** table at the end as you go.

## 1. Automatic checks (5 min)

Run these from the repo root. Each one must end without an error.

```bash
pnpm install
pnpm test
pnpm lint                             # type check
pnpm build:app
cargo check --manifest-path app/src-tauri/Cargo.toml
BOOT_WAIT='TESTS:DONE' bash scripts/boot-test.sh datapack datapack-editor tests/boot/mapcraft-tests  # 0 FAIL
node scripts/gen-sample.ts && bash scripts/boot-test.sh datapack datapack-editor .cache/sample/datapack .cache/sample/editor-datapack
```

Add `--version 26.3` to the boot commands to test 26.3 too.

## 2. Prepare a test world

1. Start Minecraft **26.4** (and **26.3** to test that version too) once with the launcher. This also gives the app the client jar it needs for block and item textures.
2. Create a new world: **Creative**, **Allow cheats ON**, Superflat. Name it `mapcraft-test`.
3. Quit the world, but leave Minecraft open.

## 3. Start the app

```bash
pnpm dev:app
```

- [x] The window opens, and the title bar buttons (minimize, maximize, close) work.
- [x] **Options**: the game, saves, resource and temp folders point to your `.minecraft`; the folder buttons line up with their fields. The *Target Minecraft version* select shows 26.4 for a new map. Switch it to 26.3: a toast confirms, the status bar shows 26.3, `datapacks/mapcraft/pack.mcmeta` has `min_format` `[121, 0]`; switch back to 26.4: `[129, 0]`. Edit something in an editor afterwards: `mapcraft.yaml` keeps the chosen version.
- [x] **Options**: set your Minecraft username, then restart the app. The username is still there.
- [x] The language switch (en/fr) works.
- [x] Theme: on *System*, switch the operating system between light and dark: the app follows it. *Light* and *Dark* force the theme whatever the system says.

## 4. Open the map

- [x] `mapcraft-test` appears in the map list (Refresh if needed).
- [x] Click it. The editor opens with no red banner.
- [x] The world folder now has `datapacks/mapcraft/` and `datapacks/mapcraft-editor/`, and `.minecraft/resourcepacks/mapcraft-test/` exists.
- [x] Open the world in Minecraft. In **Options > Resource Packs**, enable `mapcraft-test`.
- [x] Run `/reload`. The chat shows no red error.
- [x] `/function mapcraft-editor:tools/cursor` gives you the Cursor sword, and its in-game menu opens.
- [x] While the game runs, the app does **not** show the orange "log" warning. It shows that warning when it can't read the game log.

## 5. Each editor

After every change: **save in the app**, then run `/reload` in the game and check the result.

| Editor | What to do | Expected |
|---|---|---|
| **Zones** | In game, create a zone with the cursor menu; in the app, add a second box and turn on entity tracking with one entity type | The app jumps to Zones with the box. The 2D and 3D views show both boxes and their handles move them. A flow on *enters zone* fires when you walk in, *leaves zone* when you walk out; *an entity enters* fires for the tracked type only. |
| **Flows** | Make a flow: *enters zone* → *flag compare* → *title* on `yes`, *wait 40 t* → *play sound* on `no`. Turn the trace on with `/function mapcraft:debug/on` | Both branches behave as drawn. The chat traces each node (`flow 1 › n3 …`). Problems lists a node that names a deleted zone. Delete a link with **Delete**; an event node has no input handle. |
| **Cutscene** | In game, create a cutscene and add 3 points; then follow the *Cutscenes* list under this table | The points appear in the app. Start the cutscene in game: the camera moves, then you are put back where you started, in the same game mode. |
| **Sound** | Import a wav, an mp3 and an `.ogg` (with *Mono* and *Trim*); set a subtitle; make a list and an area on a zone; give a cutscene line a voice | Each plays in the app and the pads draw variants. In game, `function mapcraft:sound/play {sound:"<path>"}` plays it with its subtitle; entering the area starts its music; the cutscene plays the voice at the actor. With *Mute vanilla music*, no vanilla music plays. |
| **Recipe** | Make 1 shaped, 1 shapeless, 1 furnace, 1 stonecutter and 1 smithing recipe | Each one works in the right block in game. |
| **Advancement** | Follow the *Advancements* list under this table | Each line holds. |
| **Utility** | Browse blocks, items and entities, then search one | Textures show. If not, check that the map's version was started once (step 2). |
| **Function editor** | Open a `.mcfunction` file, edit it, save, then cancel an edit | The file changes on disk, and the cancelled edit is not saved. |

**Cutscenes**

- [x] The 2D relief matches the world near the path; the 3D view flies with W/A/S/D/Q/E, pans with right-drag, and a double-click on the terrain adds a key. *Camera view* shows the shot at the playhead.
- [x] Add an actor with keys, a state, a dialogue line and a sound. Delete each kind of element from the timeline with **Delete**: it goes, and nothing else does. **Ctrl+Z** and **Ctrl+Y** undo and redo.
- [x] *Play in game*, then `/reload`: the cutscene plays once. *Play from the playhead* starts it at that time, with the actors in place.
- [x] Right-click a camera point label in game: *Delete this point*, *Move it to my position*, *Teleport me to it* and *Preview from it* each do what they say, and the app follows.
- [x] Make a rig (block parts, then an item part) in *Rigs*, give it to an actor, add bone keys and face keys with lips and auto blink: the parts move together, the bones turn at their time, the face changes and blinks.
- [ ] Right-click an actor point label in game (one label per actor key, "<actor> · n · t s"): *Delete this point* and *Move it to my position* (your feet, not your eyes) change that actor key in the app, not a camera key; *Teleport me to it* puts your feet on the point; *Preview from it* plays from its time. A stale point (moved in the app first) is refused with a message.
- [ ] In *Rigs*, import a Blockbench `.bbmodel` with 2+ nested bones, a rotated cube and an embedded texture: one part per bone with the right parents; `assets/mapcraft_rig/` (models, items, textures) appears in the map's resource pack; the notes list rounded rotations and say animations are not imported. In game, the rig is whole, faces the right way (not turned 180°) and its textures map correctly.
- [ ] Give an armor stand actor two states with a `Pose`, the first with a transition (*Ease in-out*): in game the limbs move smoothly from one pose to the other. With *None (jump)* they snap at the second state's time, as before.

**Advancements**

- [x] Create a tab of 3 (root with a background, a goal, a child) with a styled title (colour, bold) and a goal frame. Nothing shows in `L` before the first grant; after it, the tab appears, the toast frame and the colours are right. On the canvas, the white connecting lines are not cut where they meet.
- [x] Create a detector *a player eats* on `golden_apple`, and a flow on *An advancement is done* that sends a chat message. Eat two golden apples: the message shows twice (the detector is re-armed).
- [x] Flow with *The player has an advancement*: on a tab advancement, the `no` branch before the grant and `yes` after; with a criterion chosen, only that criterion counts. On a detector it is always `no` (and Problems warns).
- [x] Flow with *Grant or revoke an advancement* (grant): the advancement is granted. Note whether its reward function runs and whether *An advancement is done* fires: ______
- [x] *Hide vanilla tabs* on, reload the world: no Minecraft, Nether, End, Adventure or Husbandry tab in `L`. Off and reload, then `/advancement grant @s only minecraft:story/root`: the Minecraft tab comes back (the vanilla progress was dropped, so each tab needs its root again).
- [x] On the canvas, drag a node onto another: it moves, its id (`mapcraft-data:<id>`) is unchanged. Drag a node onto its own child: refused with a message.
- [x] In a criterion, open *Raw JSON*, add a condition the form lacks, leave the field, save and reopen: it is kept (as a chip), and the game loads the pack with no `Couldn't load advancement` in the log.
- [x] In a flow, *New detector…* then *Open in the advancement editor* land on the right screen.

**Sound, flows, recipes, function editor**

- [ ] Import a loud file: the dialog shows its peak (dBFS) and loudness (LUFS). With *Normalize*, the imported sound measures about -14 LUFS, or less when its peak would pass -1 dBFS; the gain input is disabled. With a gain of -6 dB it is clearly quieter. An `.ogg` imported with no option is byte-identical to the source.
- [ ] Mark a music with a known length as a *Music disc* (description, comparator 7). Reopen the world (a new disc loads only at world open, not on `/reload`), run `function mapcraft-data:sound/disc/<path>/give {count:1}`: the disc plays the sound in a jukebox, its tooltip shows the description, a comparator next to the jukebox gives 7. A flow *Give an item* with that disc gives it.
- [ ] `function mapcraft:sound/say {sound:"<voice>"}` on a voice longer than 5 s: the line stays in the action bar the whole time, without blinking. A second `say` replaces it at once; `sound/stop` on that voice and `sound/stop_all` clear it.
- [ ] Play list A, wait for its 2nd track, `function mapcraft:sound/music/push {id:<B>}`, then `sound/music/pop`: list A comes back on its 2nd track (from that track's beginning), then goes on with the 3rd.
- [ ] *Sound → Music*: drag on the map draws a zone and its area; click a zone to select its area; move and resize it; the table below follows the selection. The new zone shows in *Zones*. In game, entering it starts its music.
- [ ] Flow with *Run in order* (3 outputs, a *Wait 40 t* on output 1): outputs 2 and 3 run at once, output 1's next node 2 s later. Add and remove outputs in the inspector; removing one deletes its links. The inspector shows the node's help text.
- [ ] Recipe slot with 2 items (oak and birch planks) and another with the tag `#minecraft:planks`, plus a nested tag such as `#minecraft:enchantable/armor` in the list: saved, reopened intact, and each works in game with any of the items.
- [ ] Function editor: commands, `execute` subcommands, selectors and their arguments, `~ ^`, SNBT, strings, numbers, comments and `$` / `$(var)` macro lines are coloured, in the light and dark themes. **Ctrl+S** saves, **Ctrl+Z** undoes, the editor is read-only while saving.

- [x] Close and reopen the map. Everything is still there (`mapcraft.yaml` in the world folder).

## 5a. App shell and navigation

- [x] Navigate between editors and Settings: the rail stays visible, and the breadcrumb names the map and the editor.
- [x] On the map home page, check the map name, bridge status and editor cards. Compare the counts with the elements in each editor and use the cards to open them.
- [x] With the game running, the status bar shows the bridge, player and Minecraft version. Save a change: the saved time and pending-change count update. Run `/reload`: the reload status catches up. Stop the game: the bridge reports it is disconnected.
- [x] Open the command palette with **Ctrl+K**. Search for an existing element, select it with the arrow keys and Enter: the editor opens on it. Close it with Escape. Press **?** for the shortcut sheet, then test **G** followed by **Z**, **F**, **C**, **S**, **R**, **P**, **U** and **,**.
- [x] Change an element and press **Ctrl+Z**: the previous value returns. **Ctrl+Shift+Z** brings the change back. Delete a zone, a flow and an advancement: each goes without a confirmation, and the toast's **Undo** restores it. Delete a sound: **Undo** restores it; deleting an orphan file asks first.
- [x] In Recipes, choose **New recipe** and try each station card. Each new recipe appears in the list with its station icon, and selecting it shows only that station's controls.
- [x] Make a normal save and generate the datapack: no start or success toast. Cause a safe failure, such as an export to an inaccessible folder: the error is visible.
- [x] Open a cutscene, then the status-bar **Companion** button. The narrow window stays on top beside Minecraft, shows the bridge and the reload gap, and offers **Generate**. Add a cutscene point in game: it appears in the live list and in the cutscene. Back in the main window, its size, position and editor are restored.
- [x] In the companion with the Zones editor active, capture a box in game: it appears in the live list and the editor.
- [x] In every editor: list search fields and their **+** buttons have the same height, lists start at the top, and no inspector field overflows its panel.

## 5b. In-game tools and overlays

- [x] With the Cursor equipped, try left and right clicks in each selection, fill, copy and paintbrush mode. The action responds and the selection follows the player. Put the Cursor away: the click detector around you is removed.
- [x] Select a region, then copy and paste at 0°, 90°, 180° and 270°: directional blocks face the right way. Repeat with cut: the source is cleared. Try a fill and the in-game Undo: the area returns to its previous blocks.
- [x] Create a zone and a cutscene with several points, save and `/reload`. Near them, the zone has a box and a label; the cutscene has a path, point labels and look-direction markers. The home menu's overlay Off and On hide and show them. Walk away and back: they return without duplicates.
- [x] Put the Cursor away before clicking a label (its interaction can catch the click). Left-click a zone label, then a cutscene label: the app opens the matching editor on that element.
- [x] Right-click a zone label: the dialog offers *Open in Mapcraft*, *Enable*/*Disable*, *Edit box 1*, *Add a box*, *Teleport inside* and *Delete zone* (with a confirmation). Try each: the app and the label follow after `/reload`.

## 6. Export

- [x] Use the export button and choose a folder. You get a zip.
- [x] Unzip it into `saves/` under another name. The world opens, its resource pack loads (`resources.zip`), and no editor box or label shows.
- [x] Export again into the same folder. The old zip is replaced with no error.
- [x] Optional: export a big map (about 500 MB). The app stays responsive, and the zip loads in the game.

## 7. Error cases

- [x] Open a **v1** map (one with `mapcraft.db`). The app refuses with a message and changes nothing in the folder.
- [x] Break `mapcraft.yaml` by hand (remove a `:`), then open the map. You get an error with a line number, and the file is not overwritten.

## 8. Site

```bash
pnpm dev:site
```

- [x] Pages open in en and fr. Search works, and the mcfunction code blocks are colored.

## 9. Other systems (later)

Repeat steps 3 to 6 on **Linux** and **macOS**. On macOS, also check that `.ogg` plays and that an import converts in the Sound editor.

## Bugs

| # | Step | What happened | Expected |
|---|---|---|---|
| 1 | Export | text & level of loader don't change | - |
