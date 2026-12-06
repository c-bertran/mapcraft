# Sound module: design (step 1, functions)

Branch `v3`, 2026-12-06. Request: the `music` builtin becomes the module for **every sound of a map** (music, voice
lines, sound effects, ambiences, UI). Model: Godot audio, a little simpler, as complete. No app code here: this document,
then UI mockups (step 2) after the user's go.

Read with: `.agents/skills/mapcraft-dev/project.md`, `docs/prompts/datapack.md`, `docs/design/cutscene-followups-plan.md`
(C-D5: cutscene dialogue and audio tracks).

## Decisions (the user, 2026-12-06)

- **S-D1** `mapcraft.yaml` goes to **`version: 2`**, with **no migration**: a `version: 1` file is refused with a clear
  message, as a legacy `mapcraft.db` map is (§7.2).
- **S-D2** The builtin is named **`sound`** (route `/sound`): Minecraft's own word (`sounds.json`, `playsound`).
- **S-D3** A rename never leaves an alias event behind.
- **S-D4** The **voice sound carries its dialogue** (speaker, text). A cutscene dialogue line links a voice and shows
  its text; the text is not copied (§5.4).
- **S-D5** Music and ambience areas sit on **trigger boxes only**. No biome areas.
- **S-D6** A **WASM Vorbis encoder** is added: the app converts, downmixes and normalizes on import (§4.2).
- **S-D7** No compatibility API: the runtime moves to **`MC_Sound*`** scores; `MC_Music`, `MC_MusicTime`, `RepeatMusic`
  are removed.
- **S-D8** Muting the vanilla music is a **toggle in the builtin, off by default**.
- **S-D9** UI: mockup **C** (one workshop per kind: Music = area map + list, Voice = editable script, sfx / ambience /
  UI = pads, Ctrl+K finder), plus an **"All" tab** taken from B (filterable table, bulk actions) and the **sectioned
  inspector** of A. See `docs/design/sound-mockups/c-par-usage.html`.

## 0. What exists (read in the code, HEAD `6abd5d8`)

- **Data** (`app/src/core/mapFile.ts:140`): `music[{id, name, category, replace?, subtitle?, duration?, sounds[{name, type?,
  volume?, pitch?, weight?, stream?, preload?, attenuation_distance?}]}]`. `name` is both the sounds.json key and a folder.
  `category` includes `none` (generated as `master`).
- **Files** (`builtin/music/lib/files.ts`): `.ogg` files are copied into the map's resource pack, under
  `assets/mapcraft/sounds/<music name>/<file>.ogg`; `music-metadata` reads the duration. One file per upload, no checks
  (channels, codec), no orphan handling. A file over 4 s turns `stream` on.
- **Generator** (`core/gen/music.ts`): `assets/mapcraft/sounds.json` keyed by `name` (event `mapcraft:<name>`), plus
  `data/mapcraft-data/function/music/<id>.mcfunction` and `music/execute`. `subtitle` is written raw into sounds.json,
  where Minecraft expects a translation key.
- **Runtime** (`datapack/.../built_in/music/`, called from `mapcraft:main` for every player, every tick):
  `MC_Music` = music id, `MC_MusicTime` = ticks, tag `RepeatMusic` = loop, `MC_Music = -1` = stop (`reset` runs
  `stopsound` on 10 sources). `music/execute` is one `execute if score` line per music, for every player, every tick.
- **Cutscenes**: `sounds[{id, t, sound, source, volume, pitch, at}]` with `sound` a free `ns:path` string
  (`components/SoundForm.vue`, typed by hand), and `dialogue[{id, t, speaker?, actor?, text, duration, display}]`.
- **Wiring**: `builtin/front.ts`, `builtin/routes.ts`, `palette.ts` (`GO_KEYS.s = 'music'`, palette index),
  `pages/Main.vue` (special case "music has no s"), `mapData.ts` (`generators`, owned folder `function/music`),
  `scripts/gen-sample.ts`, `tests/sample-map/mapcraft.yaml`, `site/.../editors/music.md` (en, fr), `site/astro.config.*`.

## 1. Facts this design relies on

Wiki pages are minecraft.wiki. **Probe** = checked on a 26.3 server this session (`.cache/probe/sound/`, run `sound`).

| # | Fact | Source |
|---|---|---|
| F1 | sounds.json event fields: `replace` (default false), `subtitle` (a **translation key**; absent = no closed caption), `sounds`. Per sound: `name`, `volume` (1.0, > 0), `pitch` (1.0), `weight` (int, 1, not 0), `stream` (false; true for long sounds, false allows more instances), `attenuation_distance` (int, 16, not 0), `preload` (false), `type` (`file` \| `event`). A sound may be a bare string. One bad entry makes the **whole** sounds.json ignored. | wiki *Sounds.json* |
| F2 | "If the sound file has one channel (mono), it can be played locationally… If the file has two channels (stereo), the volume does not change (for example music, ambient sounds)." | wiki *Sounds.json* |
| F3 | `name` maps to `assets/<ns>/sounds/<path>.ogg`. The wiki pages read do **not** state "Vorbis only"; an Opus stream in an `.ogg` is **unverified** (client TODO). | wiki *Sounds.json* |
| F4 | `playsound <sound> [<source>] [<targets>] [<pos>] [<volume>] [<pitch>] [<minVolume>]`. Sources: `master music record weather block hostile neutral player ambient voice ui`. Volume > 1 does not get louder: the 16-block range is multiplied. Pitch 0–2, below 0.5 = 0.5. `minVolume` lets players outside the range hear it from ~2 blocks away. Fails if nobody hears it. | wiki *Commands/playsound* |
| F5 | `stopsound <targets> [<source>] [<sound>]`, `*` = every source. **Probe**: `stopsound @a ui` and `stopsound @a * <sound>` load; `stopsound @a *` alone is rejected (incomplete). | wiki *Commands/stopsound* + probe |
| F6 | `ui` sound category (slider added in 1.21.6-pre3). Java plays up to 247 general sounds at once. | wiki *Sound* |
| F7 | Jukebox songs: `data/<ns>/jukebox_song/`, fields `sound_event`, `description`, `length_in_seconds`, `comparator_output` (since 1.21). The song is sent as a jukebox event, not a normal sound; it is cut at `length_in_seconds`. Item component `minecraft:jukebox_playable` = a song id string. **Probe**: a song with an inline `sound_event: {sound_id: "mapcraft:…"}` loads, and an item with `minecraft:jukebox_playable:"probe:theme"` summons. | wiki *Jukebox song definition*, *Data component format/jukebox_playable* + probe |
| F8 | Environment attributes `minecraft:audio/background_music` (`default`, `creative`, `underwater` → `sound`, `min_delay`, `max_delay`, `replace_current_music`), `audio/music_volume` (float, "fades over time to this value"), `audio/ambient_sounds` (`mood`, `additions`, `loop`), resolved **at the camera position**, set by dimension types and biomes (also timelines). Since 25w42a. | wiki *Environment attribute* |
| F9 | In the 26.3 jar, `dimension_type/overworld.json` sets `background_music.default = music.game` (delay 12000–24000 t) and `creative = music.creative`. 30 more vanilla `music.*` events exist (registries.json). | server jar |
| F10 | **Probe**: a data pack biome (copy of plains + `background_music` with an inline `sound_id`, delays 0, `replace_current_music:true`, `music_volume:0.5`) loads; `fillbiome … probe:village` paints it at runtime; `if biome` sees it. An overridden `minecraft:dimension_type/overworld` without music also loads (new world). What a client hears, and whether an existing world shows the experimental-settings screen, is **unverified**. | probe |
| F11 | `fillbiome` works in 4×4×4 cells (26.4 will be block-accurate); its volume is limited by a game rule. | wiki *Commands/fillbiome* |
| F12 | Background music is not positional; the Music slider defaults to 30 %. | wiki *Sound* |

Not found on the wiki, so **unverified** (client TODO, §8): whether a `music`/`record` playsound stops vanilla music;
whether `replace:true` with `sounds:[]` silences an event; whether a looped track restarts without a gap; how
`attenuation_distance` and playsound volume combine; whether sounds.json `volume` above 1 is clamped.

## 2. Godot, feature by feature

Legend: **Take** as is · **Simpler** (how) · **Out** (why).

| Godot feature (docs page) | Mapcraft |
|---|---|
| FileSystem dock: tree of resources, drag and drop, move/rename keeps references ([first look at the editor](https://docs.godotengine.org/en/stable/getting_started/introduction/first_look_at_the_editor.html)) | **Take.** The tree is the sound path (`music/`, `voice/guard/`…). Move and rename rewrite every reference in `mapcraft.yaml`. |
| "View Owners…" (who uses this resource) | **Take** as a *Used by* list: cutscenes (tracks, dialogue), music lists, areas; user `.mcfunction` files are **searched and listed**, never rewritten. |
| Import dock: per-file settings, reimport ([importing audio samples](https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/importing_audio_samples.html)) | **Simpler.** One import sheet for the whole batch (format, mono, trim, normalize, quality), applied once: Mapcraft keeps only the resulting `.ogg`, not the source, so there is no reimport. Per-file facts are shown (length, channels, codec, rate, size, loudness). *Replace file* keeps the event and its references. |
| Import: Loop, Loop Offset (Ogg has a loop begin only) | **Simpler.** `loop` on music and ambiences, done by the runtime (restart at the end). No loop offset (playsound cannot seek, F4): an optional **intro** sound plays once, then the loop sound. |
| Import: BPM, Beat Count, Bar Beats | **Out** for now (Godot itself marks them unused outside interactive music). See *AudioStreamInteractive*. |
| WAV import: Force Mono, Max Rate, Trim, Normalize | **Take**, as import options of the WASM encoder (S-D6, §4.2): *Mono* (on by default for `sfx` and `voice`), *Trim silence*, *Normalize* (to a loudness target per kind). Max rate and 8-bit: **Out** (Vorbis quality covers it). |
| Advanced import dialog: waveform, loop preview | **Take** the waveform and preview (decoded in the webview); loop preview = play the end then the start. |
| Inspector of an AudioStream | **Take.** One inspector for the selected sound event: kind, source, subtitle, loop/intro, variants. |
| Audio buses: volume, mute, solo, bypass, effects, sends ([audio buses](https://docs.godotengine.org/en/stable/tutorials/audio/audio_buses.html)) | **Simpler.** A bus = a Minecraft **source** (F4), whose volume is the *player's* option slider, not the map's. The bottom panel keeps a **preview mixer** (one strip per kind: volume, mute, solo) that only affects preview in the app. Effects and sends: **Out** ([audio effects](https://docs.godotengine.org/en/stable/tutorials/audio/audio_effects.html)): no in-game DSP; pitch is the only transform. |
| `AudioStreamPlayer` (non-positional, `volume_db`, `pitch_scale`, `bus`, `autoplay`, `max_polyphony`) ([audio streams](https://docs.godotengine.org/en/stable/tutorials/audio/audio_streams.html)) | **Simpler.** `sound/play` = heard by the player, at the player. Volume/pitch defaults live on the event. `autoplay` = a music **area** around spawn. `max_polyphony` **Out** (the client limits to 247 sounds, F6; `stream:false` allows more instances, F1). |
| `AudioStreamPlayer3D` (`attenuation_model`, `unit_size`, `max_distance`, `max_db`, doppler, emission angle, `area_mask`, reverb bus) | **Simpler.** `sound/emit` = from a position, heard by every player in range. One **Range** field (blocks) instead of model + unit size + max distance. "Heard everywhere" (playsound `minVolume`, F4) as a switch. Doppler, emission cone, reverb areas: **Out** (no equivalent). |
| `AudioStreamPlayer2D` | **Out**: Minecraft has no 2D. |
| `AudioStreamRandomizer`: weighted streams, `random_pitch`, `random_volume_offset_db`, `playback_mode` ([class](https://docs.godotengine.org/en/stable/classes/class_audiostreamrandomizer.html)) | **Take** weighted variants (sounds.json picks one by weight, F1). **Simpler** random pitch/volume: a *jitter* tool writes extra variants of the same file with pitch/volume spread (e.g. 0.9 / 1.0 / 1.1). `PLAYBACK_RANDOM_NO_REPEATS` and `SEQUENTIAL` **Out** for one-shots (the client picks); sequential exists for music lists. |
| `AudioStreamPlaylist`: `shuffle`, `loop`, `fade_time` ([class](https://docs.godotengine.org/en/stable/classes/class_audiostreamplaylist.html)) | **Take** shuffle and loop as a **music list**, plus a gap between tracks. `fade_time` **Out**: a playing sound's volume cannot change (F4), so no fades and no crossfades. |
| `AudioStreamInteractive`: clips, transitions (from: immediate, next beat, next bar, end; fade modes; filler clip; auto-advance) ([class](https://docs.godotengine.org/en/stable/classes/class_audiostreaminteractive.html)) | **Simpler.** Switching music has two timings: **now** (stop, start) or **at the end of the current track**. A *push/pop* pair returns to the previous list (boss fight, then the area's music). Beat/bar timing, fades, fillers: **Out** for now (tick grid 50 ms, no volume change). |
| `AudioStreamSynchronized` (stems) | **Out**: layers can start together but never fade in or out. |
| `Area3D` audio bus override | **Simpler**: music and ambience **areas** (§5.3). |

## 3. What the module manages

### 3.1 One sound event, several files

The unit is the **sound event** (one sounds.json entry, F1): an id, a kind, defaults, and one or more **variants**
(file or event, with weight, volume, pitch, stream, preload, range). A footstep is one event with four files; a theme is
one event with one file.

### 3.2 Kinds

| Kind | Default source | Presets | Checks |
|---|---|---|---|
| `music` | `music` | stream on, loop on, preload off | warns over ~10 MB |
| `ambience` | `ambient` | stream on, loop on | stereo OK when global, mono when emitted |
| `voice` | `voice` | subtitle on, stream if > 4 s | mono advised (an actor speaks it in place) |
| `sfx` | `block` (editable: `neutral`, `player`, `hostile`…) | stream off | **mono required** to be positional (F2) |
| `ui` | `ui` | preload on | stereo OK |

Kind is a field, not a folder: it sets defaults and checks, and the source stays editable.

### 3.3 Folders, tags or categories: the choice

- **Folders = the id path** (Godot FileSystem). `mapcraft:voice/guard/halt` lives in `voice/guard/`. What you see is the
  id you type in a command. Cost: moving a sound changes its id, so the app rewrites references (§3.4).
- **Tags** (free labels, many per sound): good for search, but they don't give an id, and a second axis confuses.
  Not in the first slice; search covers name, path, subtitle and voice text.
- **Categories** (the current list grouped by `category`): the kind does this job, shown as a filter and a colour.

Recommendation: **folders + kind**. No tags.

### 3.4 Ids, names, renames

- Event id: `mapcraft:<path>`, path `[a-z0-9_.-]` segments joined by `/` (same rule as files, F1). The sounds.json key is
  `<path>`. Files live in `assets/mapcraft/sounds/<path-of-the-file>.ogg`.
- Each entry keeps an integer `id ≥ 1` (project rule: scores and function names). Music and ambience runtime scores hold it.
- **Rename / move** (path change): rewrite `cutscenes[].sounds[].sound`, `cutscenes[].dialogue[].voice`, music lists and
  areas in the same save (one undo step, `history.ts`), move the files, then list the hits in user `.mcfunction` files
  (`execute.mcfunction` of triggers, cutscene events) with *copy the new id*. Never edit user files.
- No alias is kept (S-D3): the old id stops existing at once.

### 3.5 Vanilla sounds

- Overrides: an entry may target a **vanilla event** (`minecraft:block.bell.use`, `minecraft:music.game`) with `replace`.
  This is the only case where `replace` matters, so the UI shows it only there.
- **Mute vanilla music** (S-D8): a toggle in the builtin, **off by default**. On, it writes the 32 `minecraft:music.*`
  events (F9) with `replace:true, sounds:[]` in `assets/minecraft/sounds.json` of the map pack. Whether an empty list
  silences is a client TODO; the fallback is one silent `.ogg`. The data-pack route (override `dimension_type/overworld`
  without `background_music`, F10) touches world registries: not chosen.
- Pickers (cutscene tracks) also list the 1991 vanilla `sound_event` ids from `registries.json`, searched, never loaded whole.

## 4. Files

### 4.1 Import

- Drop several `.ogg` files (or a folder) on a folder of the tree, or use *Import…*. One event per file, kind from the
  target folder's most common kind (else `sfx`).
- **Variant grouping**: files whose names differ only by a trailing number (`step_01…step_04`) become one event with four
  variants; the import sheet shows the grouping before it commits and lets the user undo it.
- File names are normalized (`[a-z0-9_.-]`, as `addSoundFile` does today); a name clash asks: replace, keep both, skip.

### 4.2 Formats and conversion

- An `.ogg` whose codec is **Vorbis** (`music-metadata` gives `format.codec`) and that needs no change is **copied as is**
  (no quality loss).
- Everything else is **converted** (S-D6): wav, mp3, flac, Opus `.ogg` (F3), and any file the import options change.
  1. Decode in the webview (`AudioContext.decodeAudioData`) to PCM float.
  2. Optional, per the import sheet: downmix to mono (`sfx`, `voice` default on), trim silence under −50 dB at both ends
     (Godot's threshold), normalize to a target per kind.
  3. Encode Ogg Vorbis in a Web Worker with a WASM build of libvorbis + libogg (BSD), quality 5 by default (setting).
  Chosen: `@audio/encode-ogg` 1.3.2 (MIT wrapper, Ogg only, libvorbis WASM). A probe (`.cache/probe/encoder/`) encoded
  1 s of mono PCM that `music-metadata` read back as Vorbis I; under Vite 8 the worker bundles the WASM (≈ 611 kB chunk).
  `wasm-media-encoders` was dropped: it also ships an LGPL LAME build.
- Limits: decodable formats depend on the webview (WebView2 handles wav/mp3/flac/ogg; macOS and Linux webviews are
  **unverified**, an undecodable file is refused with the reason). A long track takes seconds to encode: the import sheet
  shows per-file progress and stays cancellable.

### 4.3 What the app reads from each file

- **Length** (`format.duration`): the event's length = its longest variant; music lists and voice lines use it.
- **Channels** (`format.numberOfChannels`): a stereo file in an event used positionally (`emit`, cutscene `at: actor`,
  an area emitter, kind `sfx`) is flagged: it will not fade with distance (F2). The fix offered is *Make mono*.
- **Waveform** and **loudness** (peak, RMS; LUFS-like with K-weighting if cheap): decoded with `decodeAudioData`.
  Windows WebView2 decodes Vorbis; macOS/Linux webviews are unverified, so the waveform is optional and degrades to a bar.
  A file much louder or quieter than the median of its kind is flagged; the fix offered is *Normalize* (re-encodes it).
- **Silence** at start/end over 200 ms: flagged for loops and voice lines (a gap you will hear).
- **Size**: per file, per folder, total pack size in the status bar; `stream`/`preload` hints for files over 1 MB.

### 4.4 Preview

Play/stop, playhead on the waveform, loop toggle, *random variant* (draws by weight, as the client does), volume and
pitch applied (`playbackRate` with `preservesPitch = false`), preview mixer mute/solo per kind. No positional preview.

### 4.5 Problems panel

- **Missing file**: a variant points to no file → relink (pick a file) or delete the variant.
- **Orphan file**: an `.ogg` under `assets/mapcraft/sounds/` used by no variant → assign, or delete (with confirmation).
- **Broken reference**: a cutscene/list/area names an unknown `mapcraft:` event.
- Errors that would make Minecraft ignore the whole sounds.json (F1: weight 0, empty name, bad characters) are blocked at
  validation, not just shown.

## 5. In game: what the runtime offers

### 5.1 Principles

- Generated per sound in `mapcraft-data`, generic logic in `mapcraft` (runtime). All public functions are macros run
  **as a player** (`@s`) unless stated; they never reference `mapcraft_editor:`.
- **Two music-like channels per player**: `music` and `ambience`, each one track at a time. One-shots (sfx, voice, ui)
  have no channel: fire and forget.
- **No fades, no crossfade, no seek** (F4: volume and position are fixed when a sound starts). A switch is stop + start,
  now or at the end of the current track. *Resume* restarts the track from its start (or from its loop part).
- Loop = restart when `MC_SoundMusicTime` reaches the length in ticks (±1 tick). Gapless loops are a client TODO.

### 5.2 Public API (`function mapcraft:sound/…`)

| Function | Arguments | Does |
|---|---|---|
| `sound/play` | `{sound}` (path, e.g. `"sfx/door/open"`) | Plays the event to `@s`, at `@s`, with its source, volume, pitch. |
| `sound/emit` | `{sound}` | Plays the event **from the current position** to every player in range (`execute at <entity>` or `positioned` first). Uses the event's range and "heard everywhere" setting. |
| `sound/stop` | `{sound}` | `stopsound @s * mapcraft:<sound>` (F5). |
| `sound/stop_all` | — | Stops every source for `@s`, clears both channels. |
| `sound/say` | `{sound}` | Voice line: `play` (or `emit` if run at an actor) + its text in the action bar for its length (voice kind with `text`). |
| `sound/music/play` | `{id}` (music or music list id) | Starts it now on the music channel. |
| `sound/music/queue` | `{id}` | Starts it when the current track ends. |
| `sound/music/stop` | — | Stops the music channel. |
| `sound/music/next` | — | Next track of the current list. |
| `sound/music/push` | `{id}` | Saves the current list, plays this one. |
| `sound/music/pop` | — | Back to the saved list (from the start of its current track). |
| `sound/ambience/play` | `{id}` | Starts a looping ambience on the ambience channel. |
| `sound/ambience/stop` | — | Stops it. |
| `sound/areas/off`, `sound/areas/on` | — | Pauses or resumes area music/ambience for `@s` (a cutscene or a boss fight turns it off). Two functions instead of one macro: no macro needed. |

`sound` arguments are paths without the namespace so that macros build function ids
(`$function mapcraft-data:sound/$(sound)/play`, through a `call` guard as cutscenes do: a missing function fails only
that line). Each generated `sound/<path>/` folder holds `play`, `emit`, and for voice `say`.

### 5.3 Music lists and areas

- **Music list** (Godot AudioStreamPlaylist): `{id, name, tracks[sound paths], order: sequence | shuffle, loop, gap}`.
  A single music event is a list of one (its own id), so `music/play {id}` takes either.
- **Area** (Godot Area3D override): `{id, trigger, music?, ambience?, priority}`. It reuses a **trigger box** (no new
  geometry, the trigger overlay already shows it), but the sound runtime tests containment itself every 10 ticks:
  the trigger runtime only knows *entered*, not *left* (`built_in/trigger/main`).
  The highest-priority area containing the player wins; leaving all areas falls back to the map's default music
  (an optional *spawn* list, Godot `autoplay`). A change switches at the end of the track, or now if the area says so.
- **Ambiences**: looping, global (stereo, heard the same wherever the player stands) or **emitted** from the area centre or a point
  (mono, fades with distance; re-emitted at each loop, so a player who walks in mid-loop hears it from the next loop).
- No biome areas (S-D5): F8 and F10 stay as facts, unused.

### 5.4 Voice lines (S-D4)

- A `voice` event carries its dialogue: `speaker` and `text` (the line, as shown on screen). One source of truth: the
  sound editor is where a line is written and corrected.
- `sound/say {sound}` plays it and shows `speaker: text` in the action bar for the file's length, anywhere (trigger,
  NPC, advancement).
- A cutscene dialogue line becomes `{id, t, voice, actor?, display}` or, for a silent line, `{id, t, speaker?, text,
  duration, display}` (exactly one of `voice` and `text`). With `voice`, the generator takes speaker, text and duration
  from the sound; it plays the voice from the line's `actor` if set (positional), else at each viewer; lips
  (`face.lips`) follow the voice length. The cutscene dialogue area **shows** the linked text, read-only, with
  *Edit in Sounds*.

### 5.5 Discs and jukeboxes

Optional per music event: **disc** (`{description, comparator}`) → `data/mapcraft-data/jukebox_song/<path>.json` with
`sound_event: "mapcraft:<path>"` and `length_in_seconds` from the file (F7). The inspector shows the `give` command
(`music_disc_cat[jukebox_playable="mapcraft-data:<path>"]`). Use: music heard around an in-world jukebox, the
client's own playback. It does not replace the music channel (not per player, no stop command).

### 5.6 What changes in the runtime

- `MC_Music`, `MC_MusicTime`, `RepeatMusic` and `built_in/music/` are **removed** (S-D7), with their lines in
  `install`/`uninstall` and `mapcraft:main`. New scores, all `MC_Sound*`: `MC_SoundMusic` (music or list id),
  `MC_SoundMusicTime`, `MC_SoundMusicEnd` (length in ticks of the current track), `MC_SoundMusicStep` (index in the list),
  `MC_SoundMusicNext` (queued), `MC_SoundMusicSaved` (push/pop), `MC_SoundAmb`, `MC_SoundAmbTime`, `MC_SoundAmbEnd`,
  `MC_SoundArea`, `MC_SoundAreasOff`.
- Per tick, each player does **one comparison per channel** (`MC_SoundMusicTime >= MC_SoundMusicEnd`) instead of one line per
  music: the dispatcher runs only at track boundaries. Area tests every 10 ticks.
- Stopping the music channel runs `stopsound @s music` and `stopsound @s record`, the ambience channel
  `stopsound @s ambient`, instead of today's 10 sources; `stop_all` is a single `stopsound @s` (no source = everything, F5).
- Generated folders: `data/mapcraft-data/function/sound/` (replaces `function/music/`) and `data/mapcraft-data/jukebox_song/`.

## 6. Links with the other modules

- **Cutscenes**: `sounds[].sound` stays a string (`ns:path`), so vanilla sounds still work. The field becomes a **picker**
  (map sounds first, then vanilla, then free text); picking copies the event's default source. `dialogue[]` lines link a
  voice or hold a silent text (§5.4). The timeline can draw a sound clip with its real length and waveform.
  Cutscene playback turns areas off for viewers (`sound/areas {on:0b}`) and back on at the end: optional per cutscene,
  default on, with "stop music" / "keep music".
- **Triggers**: no schema change. The trigger inspector gains *Sounds*: the areas that use this box, and snippets to copy
  into `execute.mcfunction` (`function mapcraft:sound/play {sound:"…"}`).
- **Events** (cutscene events, advancements rewards, user functions): the same snippets; the sound inspector has
  *Copy command* for play, emit, music/play.
- **Palette**: `s` keeps going to sounds; the palette indexes events by path and subtitle.

## 7. Data model

### 7.1 New section

```yaml
version: 2
sounds:
  settings:
    mute_vanilla_music: false    # the builtin toggle (S-D8), default false
    spawn_music: 3               # optional: music or list id when in no area
  events:
    - id: 1                      # integer >= 1, unique across events and lists
      path: music/village_theme  # event mapcraft:music/village_theme
      kind: music                # music | ambience | voice | sfx | ui
      source: music              # optional, default from kind
      subtitle: Village theme    # optional plain text -> lang key subtitles.mapcraft.<path> (en_us + fr_fr…)
      loop: true                 # music, ambience
      intro: music/village_intro # optional, played once before the loop
      range: 16                  # optional, blocks (attenuation_distance of every file variant)
      everywhere: false          # optional, emit with minVolume
      speaker: Garde             # voice only: the dialogue this sound carries (S-D4)
      text: Halte ! Qui va là ?
      disc: { description: Village theme, comparator: 3 }   # optional
      length: 42.5               # seconds, cached from the files (longest variant)
      variants:
        - { file: music/village_theme, stream: true }
    - id: 7
      path: sfx/step/grass
      kind: sfx
      variants:
        - { file: sfx/step/grass_01 }
        - { file: sfx/step/grass_02, weight: 2, pitch: 0.95 }
        - { event: minecraft:block.grass.step }       # type: event
    - id: 30
      path: minecraft:music.game  # an override of a vanilla event
      kind: music
      replace: true
      variants: [{ file: music/village_theme, stream: true }]
  lists:
    - { id: 3, name: Village, tracks: [music/village_theme, music/market], order: shuffle, loop: true, gap: 4 }
  areas:
    - { id: 1, trigger: 2, music: 3, ambience: 12, priority: 0 }
```

Validation (valibot `strictObject`): path regex, unique ids across `events` and `lists`, unique paths, `weight` integer
≥ 1, `range` integer ≥ 1, `pitch` 0.5–2, `volume` > 0 and ≤ 1, `replace` only on a `minecraft:` path, list tracks and
area music/ambience name existing entries, area `trigger` names an existing trigger, `intro` names a music event.
`subtitle` stays plain text in the yaml: the generator writes the translation key and the lang entries (fixes today's
raw-text subtitle).

### 7.2 Version 2, no migration (S-D1)

- `version: v.literal(2, 'Unsupported map file version: expected "version: 2"')`; the `music:` section is gone.
- A `version: 1` file is refused before anything is written, with a message that names the change. No migration code:
  `migrateCutscene` (v1 cutscene points) is **removed** too, with its tests.
- `loadMapData` creates `version: 2` for a new map. The sample map, `mapFile.test.ts` fixtures, the version check in
  every test and the doc pages move to 2. The `.ogg` files of an old map stay in its resource pack and show up as
  **orphans** (§4.5), so they can be reassigned instead of lost.

### 7.3 The rename

Builtin `music` → **`sound`** (route `/sound`, folder `app/src/builtin/sound/`, icon `graphic_eq`, menu *Sounds* /
*Sons*). Touches: `builtin/front.ts`, `builtin/routes.ts`, `palette.ts` (`GO_KEYS.s`, index), `pages/Main.vue` (the
"music has no s" special case disappears: the section is `sounds`), `i18n/*/components/palette.ts`, `mapData.ts`
(generator entry, owned folders `function/sound` and `jukebox_song`), `scripts/gen-sample.ts`,
`core/gen/music.ts` → `sound.ts` (+ test, snapshots), `mapFile.ts` (+ test), `palette.test.ts`, `history.test.ts`,
`tests/sample-map/mapcraft.yaml`, site `editors/music.md` → `editors/sound.md` (en, fr) and `site/astro.config.*`,
`.agents/skills/mapcraft-dev/project.md` (contract line), `docs/design/datapack-split.md`.

## 8. Feasibility

| Function | Effort | Risks | Only a client can tell |
|---|---|---|---|
| Schema `sounds:` + `version: 2` + rename | M | many touch points (§7.3) | — |
| sounds.json + lang subtitles + vanilla overrides | S | one bad entry kills the whole file (F1): strict validation | subtitles show; `replace` + empty list silences |
| Tree, inspector, variants, batch import, grouping | M | — | — |
| Codec/channel/length checks, size | S | — | Opus `.ogg` really fails |
| Waveform, loudness, silence | M | webview decoding on macOS/Linux | — |
| Missing/orphan/broken reference panel, used-by, rename rewrite | M | user `.mcfunction` hits are only listed | — |
| Generated `play`/`emit`/`stop`/`say` + `call` guard | S | — | range vs volume; `everywhere` |
| Music channel: lists, queue, push/pop, loop, intro | M | tick rounding | gap at loop and between intro and loop |
| Areas + ambiences (box test, priority) | M | cost per player (every 10 t) | switch feels right; emitted ambience re-emission |
| Cutscene picker + `dialogue.voice` | S | — | voice at actor is positional (mono) |
| Jukebox discs | S | — | disc plays and stops at length |
| Vanilla music mute | S | — | no vanilla music after mute |
| WASM encoder: decode, mono, trim, normalize, encode in a worker | M | new dependency (licence, size, Vite worker + wasm); webview decoding on macOS/Linux | the encoded files play in game |

**Recommended first slice** (one job, L): schema `version: 2` + rename; sounds.json with lang subtitles and the
vanilla-music toggle; the new UI (S-D9: the "All" tab, inspector, variants, batch import with grouping and the WASM encoder, preview,
checks for codec, channels, length, size; problems panel; used-by and rename rewrite); generated `play`/`emit`/`stop`;
cutscene sound picker; the runtime moved to `MC_Sound*` with single-track `music/play`/`stop` and loop.
Slice 2: lists, queue, push/pop, intro, areas on triggers, ambiences, `say` + `dialogue.voice`; the Music and Voice
workshops and the pads.
Slice 3: discs, waveform/loudness/normalize.

**User TODO (client checks)**: an Opus `.ogg` fails to play; `replace:true, sounds:[]` silences `music.game`; a `music`
playsound over vanilla music (do both play?); loop restart gap; `attenuation_distance` 32 vs playsound volume 2; a
stereo `sfx` emitted 10 blocks away keeps its volume (F2); a file encoded by the WASM encoder plays.

**Status (2026-12-06)**: slices 1 and 2 are implemented in one go (schema v2, generator, runtime, UI, encoder,
`dialogue.voice`). Shortcuts left, to pick up later:
- `say` shows the action bar once, not for the whole line.
- Cutscenes do not turn areas off by themselves: call `sound/areas/off` in the cutscene's start hook.
- No discs/jukeboxes and no loudness check (slice 3); the waveform is drawn.
- Areas are edited in a table, not on a map.
- `pop` restarts the saved list from its first track, not from its current one.
- The Ctrl+K finder is the app palette, which indexes sounds by path.

## 9. Open questions

None (2026-12-06). Mockups done, C chosen (S-D9).
