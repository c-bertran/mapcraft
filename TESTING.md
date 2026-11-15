# Testing Mapcraft v2, step by step

About an hour. Write each problem in the **Bugs** table at the end as you go.

## 1. Automatic checks (5 min)

Run these from the repo root. Each one must end without an error.

```bash
pnpm install
pnpm test                             # 67 tests
pnpm lint                             # type check
pnpm --filter @mapcraft/app build
cargo check --manifest-path app/src-tauri/Cargo.toml
bash scripts/boot-test.sh datapack tests/boot/mapcraft-tests      # 24 PASS
node scripts/gen-sample.ts && bash scripts/boot-test.sh datapack .cache/sample/datapack
```

## 2. Prepare a test world

1. Start Minecraft **26.3** once with the launcher. This also gives the app the client jar it needs for block and item textures.
2. Create a new world: **Creative**, **Allow cheats ON**, Superflat. Name it `mapcraft-test`.
3. Quit the world, but leave Minecraft open.

## 3. Start the app

```bash
pnpm dev:app
```

- [ ] The window opens, and the title bar buttons (minimize, maximize, close) work.
- [ ] **Options**: the game, saves, resource and temp folders point to your `.minecraft`. The Minecraft version shows 26.3.
- [ ] **Options**: set your Minecraft username, then restart the app. The username is still there.
- [ ] Dark mode and the language switch (en/fr) both work.

## 4. Open the map

- [ ] `mapcraft-test` appears in the map list (Refresh if needed).
- [ ] Click it. The editor opens with no red banner.
- [ ] The world folder now has `datapacks/mapcraft/`, and `.minecraft/resourcepacks/mapcraft-test/` exists.
- [ ] Open the world in Minecraft. In **Options > Resource Packs**, enable `mapcraft-test`.
- [ ] Run `/reload`. The chat shows no red error.
- [ ] `/function mapcraft:tools/cursor` gives you the Cursor sword, and its in-game menu opens.
- [ ] While the game runs, the app does **not** show the orange "log" warning. It shows that warning when it can't read the game log.

## 5. Each editor

After every change: **save in the app**, then run `/reload` in the game and check the result.

| Editor | What to do | Expected |
|---|---|---|
| **Trigger** | In game, create a trigger zone with the cursor menu | The app jumps to Trigger with the zone's coordinates. Walk into the zone and it fires. Test "only once" too. |
| **Cutscene** | In game, create a cutscene and add 3 points | The points appear in the app. Start the cutscene in game: the camera moves, then you are put back where you started, in the same game mode. |
| **Music** | Add an `.ogg` file and set its category and subtitle | It plays in the app. In game, `/playsound` with the new sound works, and the subtitle shows. |
| **Recipe** | Make 1 shaped, 1 shapeless, 1 furnace, 1 stonecutter and 1 smithing recipe | Each one works in the right block in game. |
| **Advancement** | Make a small tree of 3 advancements with different criteria | They show under `L` in game, and each unlocks when you do its action. |
| **Utility** | Browse blocks and items, then search one | Textures show. If not, check that 26.3 was started once (step 2). |
| **Function editor** | Open a `.mcfunction` file, edit it, save, then cancel an edit | The file changes on disk, and the cancelled edit is not saved. |

- [ ] Close and reopen the map. Everything is still there (`mapcraft.yaml` in the world folder).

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

Repeat steps 3 to 6 on **Linux** and **macOS**. On macOS, also check that `.ogg` plays in the Music editor.

## Bugs

| # | Step | What happened | Expected |
|---|---|---|---|
| 1 | | | |
