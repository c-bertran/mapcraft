---
title: "Sound"
description: "Import sounds, play music by area, give voices to dialogue"
---

> Every sound of your map: music, ambiences, voice lines, effects and interface sounds.

Each sound has a **path** (`sfx/door/open`) and a **kind**. The kind picks the workshop it shows in and the game's
volume slider it follows by default (music → *Music*, ambience → *Ambient*, voice → *Voice*, effect → *Blocks*,
interface → *UI*).

## Import

Click **Import** and drop audio files (wav, mp3, flac, ogg). Minecraft only reads Ogg Vorbis, so other files are
converted. Options:

- **Mono**: needed for a sound placed in the world. A stereo sound does not fade with distance.
- **Trim silence** and **Normalize to -1 dB**.
- Files named `step_1`, `step_2`… become the **variants** of one sound: the game draws one at each play, by weight.

An Ogg Vorbis file with no option is copied as is.

## Tabs

- **All**: every sound in a table. Search, filter by kind or folder, check several rows to change their kind or move them.
- **Music**: lists (tracks in sequence or shuffled, loop, gap) and **areas**. An area plays a music and an ambience while a
  player is inside a trigger box; where areas overlap, the highest priority wins. *At spawn* plays outside every area.
- **Voice**: the lines as a script, by speaker or by cutscene. You can write a line before you record it.
- **Effects**, **Ambience**, **Interface**: pads. A click plays a variant, as the game would.
- **Problems**: missing files, files no sound uses, stereo effects, voice lines without text.

The panel on the right edits the selected sound: subtitle, volume slider, loop, range, variants, and where the sound is
used. Its **Commands** section gives the lines to copy into your functions.

**Mute vanilla music** silences Minecraft's own music on your map.

## In game

```mcfunction
function mapcraft:sound/play {sound:"sfx/door/open"}      # to the player, at the player
execute at @e[tag=bell] run function mapcraft:sound/emit {sound:"sfx/bell"}   # from a place
function mapcraft:sound/music/play {id:20}                # a music or a list, now
function mapcraft:sound/music/queue {id:20}               # after the current track
function mapcraft:sound/areas/off                         # pause area music (a boss fight)
```

Also: `sound/stop`, `sound/stop_all`, `sound/say`, `sound/music/stop|next|push|pop`, `sound/ambience/play|stop`,
`sound/areas/on`. All run as a player.

## Cutscenes

A dialogue line can take a **voice**: pick a voice sound and the line shows its text, plays it at the actor (or at the
camera), and lasts as long as the recording.
