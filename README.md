<h1 align="center">
  <img height="128" src="app/src-tauri/icons/128x128@2x.png" alt=""><br/>
  Mapcraft
</h1>

<p align="center">A free desktop editor for Minecraft Java adventure maps. No mod needed.</p>

<p align="center">
  <a href="https://github.com/mapcraft-app/mapcraft/releases/latest">Download</a> ·
  <a href="site/src/content/docs">Documentation</a> ·
  <a href="https://discord.gg/PMEFsW3ac9">Discord</a>
</p>

---

Making an adventure map means writing a lot of commands, JSON and math by hand. Mapcraft does that part for you. You
build your map in the game as usual. Mapcraft gives you editors for the logic around it, then writes the datapack and
the resource pack for you.

It works with **Minecraft Java 26.3 and 26.4** on Windows, macOS and Linux.

## What you can make

| Editor | What it does |
|---|---|
| **Zones** | Areas of the world. Something happens when a player enters, leaves or stays inside one. |
| **Flows** | Node graphs that link everything else together. For example: when a player enters a zone, check a flag, show a title, wait, then play a sound. |
| **Cutscenes** | A camera path with a timeline: actors, poses, dialogue, sounds and display-entity rigs. You can preview it in 2D or 3D, then play it in game. |
| **Sounds** | Import audio files (wav, mp3, ogg). Mapcraft converts them, then you set up music lists, music areas and voice lines. |
| **Advancements** | Your own advancement tabs, shown the way the game draws them. Also detectors that react to what players do, and a way to hide or replace the vanilla tabs. |
| **Recipes** | Crafting, furnace, stonecutter and smithing recipes. |
| **Utility** | Look up blocks, items and entities, with their textures. |

You also get building tools in the game: selection, fill, copy and paste with rotation, a paintbrush, and undo.

## How it works

- **No mod.** Mapcraft reads the game's log. The in-game tools print commands there, and the app picks them up live.
  For example, if you add a camera point in the game, it shows up in the app right away.
- **Everything is saved in one file.** Your map's data lives in a single `mapcraft.yaml` in the world folder. Mapcraft
  writes the datapack and the resource pack from that file each time you save.
- **What players get.** The export makes one zip with the world and its resource pack. The editing tools are left out.

## Install

Get the installer for your system from the [latest release](https://github.com/mapcraft-app/mapcraft/releases/latest).
The app updates itself after that.

Mapcraft is not signed:

- **Windows:** SmartScreen may block it. Click **More info**, then **Run anyway**.
- **macOS:** right-click the app, choose **Open**, then confirm.

The [getting started guide](site/src/content/docs/startup.md) walks you through your first map.

## Contributing

Bug reports, ideas and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before you start. For
questions, use [Discord](https://discord.gg/PMEFsW3ac9).

## License

Mapcraft is free software under the [GNU General Public License v3.0](LICENSE).
Copyright (C) 2020–2026 Clément Bertrand.

Mapcraft is not an official Minecraft product. It is not approved by or associated with Mojang or Microsoft.
