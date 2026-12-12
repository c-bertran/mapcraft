# Testing Mapcraft v3, step by step

About an hour. Write each problem in the **Bugs** table at the end as you go.

## 1. Automatic checks (5 min)

Run these from the repo root. Each one must end without an error.

```bash
pnpm install
pnpm test
pnpm lint                             # type check
pnpm --filter @mapcraft/app build
cargo check --manifest-path app/src-tauri/Cargo.toml
BOOT_WAIT='TESTS:DONE' bash scripts/boot-test.sh datapack datapack-editor tests/boot/mapcraft-tests  # at least 37 PASS
node scripts/gen-sample.ts && bash scripts/boot-test.sh datapack datapack-editor .cache/sample/datapack .cache/sample/editor-datapack
```

## 2. Prepare a test world

1. Start Minecraft **26.4** (and **26.3** to test that version too) once with the launcher. This also gives the app the client jar it needs for block and item textures.
2. Create a new world: **Creative**, **Allow cheats ON**, Superflat. Name it `mapcraft-test`.
3. Quit the world, but leave Minecraft open.

## 3. Start the app

```bash
pnpm dev:app
```

- [ ] The window opens, and the title bar buttons (minimize, maximize, close) work.
- [ ] **Options**: the game, saves, resource and temp folders point to your `.minecraft`. The *Target Minecraft version* select shows 26.4 (latest) for a new map. Switch it to 26.3: a toast confirms, the status bar shows 26.3, `datapacks/mapcraft/pack.mcmeta` has `min_format` `[121, 0]`; switch back to 26.4: `[129, 0]`. Edit something in an editor afterwards: `mapcraft.yaml` keeps the chosen version.
- [ ] **Options**: set your Minecraft username, then restart the app. The username is still there.
- [ ] The language switch (en/fr) works. Switch the operating system between light and dark: the app follows it.

## 4. Open the map

- [ ] `mapcraft-test` appears in the map list (Refresh if needed).
- [ ] Click it. The editor opens with no red banner.
- [ ] The world folder now has `datapacks/mapcraft/` and `datapacks/mapcraft-editor/`, and `.minecraft/resourcepacks/mapcraft-test/` exists.
- [ ] Open the world in Minecraft. In **Options > Resource Packs**, enable `mapcraft-test`.
- [ ] Run `/reload`. The chat shows no red error.
- [ ] `/function mapcraft_editor:tools/cursor` gives you the Cursor sword, and its in-game menu opens.
- [ ] While the game runs, the app does **not** show the orange "log" warning. It shows that warning when it can't read the game log.

## 5. Each editor

After every change: **save in the app**, then run `/reload` in the game and check the result.

| Editor | What to do | Expected |
|---|---|---|
| **Trigger** | In game, create a trigger zone with the cursor menu | The app jumps to Trigger with the zone's coordinates. Walk into the zone and it fires. Test "only once" too. |
| **Cutscene** | In game, create a cutscene and add 3 points | The points appear in the app. Start the cutscene in game: the camera moves, then you are put back where you started, in the same game mode. |
| **Sound** | Import a wav, an mp3 and an `.ogg` (with *Mono* and *Trim*); set a subtitle; make a list and an area on a trigger; give a cutscene line a voice | Each plays in the app and the pads draw variants. In game, `function mapcraft:sound/play {sound:"<path>"}` plays it with its subtitle; entering the area starts its music; the cutscene plays the voice at the actor. With *Mute vanilla music*, no vanilla music plays. |
| **Recipe** | Make 1 shaped, 1 shapeless, 1 furnace, 1 stonecutter and 1 smithing recipe | Each one works in the right block in game. |
| **Advancement** | Follow the *Advancements in game* list just under this table | Each line below holds. |
| **Utility** | Browse blocks and items, then search one | Textures show. If not, check that the map's version was started once (step 2). |
| **Function editor** | Open a `.mcfunction` file, edit it, save, then cancel an edit | The file changes on disk, and the cancelled edit is not saved. |


**Advancements in game**

- [ ] Create a tab of 3 (root with a background, a goal, a child) with a styled title (colour, bold) and a goal frame. Nothing shows in `L` before the first grant; after it, the tab appears, the toast frame and the colours are right.
- [ ] Create a detector *a player eats* on `golden_apple`, and a flow on *An advancement is done* that sends a chat message. Eat two golden apples: the message shows twice (the detector is re-armed).
- [ ] Flow with *The player has an advancement*: on a tab advancement, the `no` branch before the grant and `yes` after; with a criterion chosen, only that criterion counts. On a detector it is always `no` (and Problems warns).
- [ ] Flow with *Grant or revoke an advancement* (grant): the advancement is granted. Note whether its reward function runs and whether *An advancement is done* fires: ______
- [ ] *Hide vanilla tabs* on, reload the world: no Minecraft, Nether, End, Adventure or Husbandry tab in `L`. Off and reload: they come back.
- [ ] On the canvas, drag a node onto another: it moves, its id (`mapcraft-data:<id>`) is unchanged. Drag a node onto its own child: refused with a message.
- [ ] In a criterion, open *Raw JSON*, add a condition the form lacks, leave the field, save and reopen: it is kept (as a chip), and the game loads the pack with no `Couldn't load advancement` in the log.
- [ ] In a flow, *New detector…* then *Open in the advancement editor* land on the right screen, and *New flow* from an advancement prefills its `advancement` field.

- [ ] Close and reopen the map. Everything is still there (`mapcraft.yaml` in the world folder).

## 5a. App shell and navigation (v3)

- [ ] Open a map and navigate between editors and Settings: the rail stays visible, the breadcrumb identifies the map and editor, and Settings contains the map directory and language options.
- [ ] On the map home page, check the map name, bridge status and editor cards. Compare the counts with the elements in each editor and use the cards to open them.
- [ ] With the game running, check the status bar shows the bridge, player and Minecraft version. Save a change: the saved time and pending-change count update. Run `/reload`: the reload status catches up. Stop the game and check the bridge reports it is disconnected.
- [ ] Open the command palette with **Ctrl+K**. Search for an existing element, select it with the arrow keys and Enter, and check the editor opens on it. Reopen the palette and close it with Escape. Press **?** for the shortcut sheet, then test **G** followed by **T**, **C**, **S**, **R**, **P**, **U**, and **,** to open the corresponding editor or Settings.
- [ ] Change an element and press **Ctrl+Z**: the previous value returns and an undo toast appears. Press **Ctrl+Shift+Z**: the change returns and a redo toast appears. Delete a trigger: it disappears without a confirmation, and the toast's **Undo** restores it. Delete a sound: the toast’s **Undo** restores it; deleting an orphan file asks first.
- [ ] In Recipes, choose **New recipe** and try the crafting 2×2, crafting 3×3, cooking, stonecutter and smithing station cards. Each new recipe appears in the shared list with its station icon, and selecting it shows only the controls for that station. Save, reload and check representative recipes in game.
- [ ] Make a normal save and generate the datapack: no start or success toast appears. Cause a safe failure, such as choosing an inaccessible destination for an export, and check that the error is visible.
- [ ] Open a cutscene in the editor, then use the status-bar companion button. Check the narrow window stays on top beside Minecraft, shows the bridge and pending reload gap, and offers **Generate**. Add a cutscene point in game: it appears in the live list and in the still-open cutscene. Return to the main window and check its previous size, position and editor are restored.
- [ ] In the companion, capture trigger corners while the trigger editor is active: they appear in the live list and the editor. A command for a different editor can appear in the list but is not applied until that editor is active; verify capture again with the correct editor open.

## 5b. In-game tools and overlays (v3)

- [ ] With the Cursor equipped, try left and right clicks in each available selection, fill, copy and paintbrush mode. The intended tool action responds and the cursor/selection follows the player. Put the Cursor away: the enclosing click detector is removed.
- [ ] Select a region, then test copy and paste at 0°, 90°, 180° and 270°; directional blocks face the expected direction. Repeat with cut: the source is cleared and the rotated destination is correct. Try a fill and the in-game Undo action: the changed area returns to its previous blocks.
- [ ] Create a trigger and a cutscene with multiple points, save in the app and `/reload`. Near them, the trigger has a box and label; the cutscene has a path, point labels and look-direction markers. Use the home menu's overlay Off and On controls: overlays disappear and return. Move away and back: nearby overlays return without accumulating duplicates.
- [ ] Put the Cursor away before clicking a label: its enclosing interaction can otherwise intercept the click. Left-click a trigger label, then a cutscene label: the app opens the matching editor and selects the corresponding element.
- [ ] With the trigger editor open and the Cursor put away, right-click a trigger label: a dialog names the trigger and offers Only once on/off, Re-capture corners and Teleport inside. Turn Only once on, `/reload`, and check that the label changes to the once color; turn it off and check the repeatable color returns after another reload. Choose Teleport inside and confirm the player lands inside the zone. Choose Re-capture corners, select new corners, and verify a **new** trigger is created from them.

## 5c. UI migration checks (v3)

- [ ] In `pnpm dev:app`, open `/dev/ui` and compare the controls in both themes with `docs/design/mapcraft-ui.html`; labels, states and keyboard focus are visible.
- [ ] In both OS themes, use the converted Settings, Sound, Cutscene, Trigger and Utility, and the Advancement editor editors. Check buttons, menus, tabs, splitters and dialogs with mouse and keyboard; invalid input shows a readable error, and selections remain visible.

## 6. Export

- [ ] Use the export button and choose a folder. You get a zip.
- [ ] Unzip it into `saves/` under another name. The world opens, and its resource pack loads (`resources.zip`).
- [ ] Export again into the same folder. The old zip is replaced with no error.
- [ ] Optional: export a big map (about 500 MB). The app stays responsive.

## 7. Error cases

- [ ] Open a **v1** map (one with `mapcraft.db`). The app refuses with a message and changes nothing in the folder.
- [ ] Break `mapcraft.yaml` by hand (remove a `:`), then open the map. You get an error with a line number, and the file is not overwritten.

## 8. Site

```bash
pnpm dev:site
```

- [ ] Pages open in en and fr. Search works, and the mcfunction code blocks are colored.

## 9. Other systems (later)

Repeat steps 3 to 6 on **Linux** and **macOS**. On macOS, also check that `.ogg` plays and that an import converts in the Sound editor.

## Bugs

| # | Step | What happened | Expected |
|---|---|---|---|
| 1 | | | |
