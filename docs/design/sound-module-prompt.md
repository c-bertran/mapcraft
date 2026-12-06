# Prompt: rethink the "music" module as a sound module (functions, then UI mockups)

Paste everything below the line into a new conversation, at the root of `j:\mapcraft`, branch `v3`.

---

## Who you are working for

The user wrote Mapcraft (a desktop editor for Minecraft Java adventure maps, **26.3 only**) alone and knows it deeply.
- Speak to them **in French**, at an expert level, briefly.
- Documents and code are in English.
- Repo `j:\mapcraft`, Windows + Git Bash, no `python` (use node).

Read first:
- `.agents/skills/mapcraft-dev/project.md` (stack, contracts, UI conventions);
- `docs/prompts/datapack.md` (in-game side rules, verified 26.3 facts);
- memory and context: `docs/design/cutscene-sequencer-plan.md` §0–2 and `docs/design/cutscene-followups-plan.md`
  (decision C-D5), because the cutscenes already have **dialogue** and **audio** tracks.

## The request (the user's words)

> *"Ce builtin porte mal son nom, car il doit être capable de gérer tous les fichiers sonores (musique, dialogues,
> bruitages) ; il faut donc repenser intégralement ce module."*

So the `music` builtin becomes a module for **every sound in a map**: music, voice lines, sound effects, ambiences.
- **Step 1**: think through the functions and write a design document.
- **Stop and wait for the user's go.**
- **Step 2**: make interface mockups.

**Don't write app code in this conversation.**

**The model is Godot.** Do what Godot does for audio, slightly simpler, but just as complete.
- Study how Godot handles audio and take what fits a Minecraft map:
  - the audio import dock (loop, loop points, per-file import settings);
  - the FileSystem dock and the inspector of an audio resource;
  - the **Audio buses** panel (buses, volume, mute/solo, effects);
  - `AudioStreamPlayer` / `AudioStreamPlayer2D/3D` (global versus positional playback, attenuation, max distance);
  - `AudioStreamRandomizer` (variants, random pitch and volume);
  - `AudioStreamPlaylist` and `AudioStreamInteractive` (playlists, transitions between clips).
  Cite the Godot docs page for each idea you take.
- **For each Godot feature**, say in the design document whether Mapcraft:
  - takes it as is;
  - takes a simpler form, and how;
  - leaves it out because Minecraft can't do it (for example real-time effects, if no in-game equivalent exists).
- "Simpler" means fewer concepts and fewer clicks for the same result. It never means leaving out something a map maker
  needs.

## What exists today (read the code to confirm, don't trust this summary blindly)

- **UI** `app/src/builtin/music/`:
  - `main.vue` and `components/{create,general,list,sound}.vue`, about 660 lines;
  - `lib/files.ts` (`addSoundFile`, `removeSoundFile`, `renameMusicDir`);
  - `lang/{en-US,fr-FR}.ts`.
  - It is older UI. Compare it with the rebuilt cutscene editor (`app/src/builtin/cutscene/`), which is the reference
    for the current style.
- **Data** (`app/src/core/mapFile.ts`):
  - `music[{id, name, category, replace?, subtitle?, duration?, sounds[{name, type?, volume?, pitch?, weight?, stream?, preload?, attenuation_distance?}]}]`;
  - the `sound` schema is around line 13;
  - `duration` is the longest file, set on upload.
- **Generator** (`app/src/core/gen/music.ts`, about 30 lines):
  - writes `assets/mapcraft/sounds.json` into the map's resource pack;
  - writes one `data/mapcraft-data/function/music/<id>.mcfunction` per entry, plus `music/execute`.
- **Runtime** (`datapack/data/mapcraft/function/built_in/music/`):
  - a per-player loop on the scores `MC_Music` (which music) and `MC_MusicTime` (ticks);
  - a `RepeatMusic` tag loops it.
  - So today a "music" is something you **start for a player** and that ends or loops. Nothing else is modelled.
- **Wiring**:
  - `app/src/mapData.ts` (`generators`, owned folder `data/mapcraft-data/function/music`);
  - `scripts/gen-sample.ts`;
  - the `music:` section of `tests/sample-map/mapcraft.yaml`.
- **Cutscenes** already play sounds:
  - `cutscenes[].sounds` (`sceneSound`, about line 104 of `mapFile.ts`) takes a free sound id (`ns:path`), a `source`,
    and volume/pitch, played with `playsound`;
  - `cutscenes[].dialogue` (lines with optional `speaker`, `actor`, `text`, `duration`, `display`).
  - The new module must become **the place those sounds come from**: picked from a list rather than typed. Design how
    without breaking the existing cutscene files.

## Step 1: functions (deliverable `docs/design/sound-module-design.md`)

Think as a map maker who ships a story map, then write the document. Cover at least the points below.

1. **What the module manages and how it is organised.**
   - Kinds: music, voice, sound effect, ambience, UI.
   - Choose between folders, tags or categories, and explain the trade-off.
   - One "sound event" (the `sounds.json` entry) with several files (random variants, weights).
   - Naming and ids (`mapcraft:<path>`), renaming without breaking references.
2. **Files.**
   - Import (drag and drop, batch), formats: **Ogg Vorbis only** in game.
   - Conversion: only if it needs no new heavy dependency; otherwise say what the user must do.
   - **Mono vs stereo**: positional sounds must be mono. Verify this on minecraft.wiki before you write it.
   - Length detection, preview playback in the app, waveform, loudness, total pack size.
   - Missing or orphan files.
3. **Every `sounds.json` feature**, checked against the wiki for 26.3: `replace`, `subtitle`, and per sound `type`
   (file / event), `volume`, `pitch`, `weight`, `stream`, `preload`, `attenuation_distance`.
   - Which ones the UI exposes, and how (presets per kind: music = stream, voice = mono, etc.).
4. **Playing in game: what the runtime must offer.**
   - **Music:** start, stop, crossfade (is it feasible?), loop, one track per player, "playlists" or areas, resume.
   - **One-shots:** play a sound for a player, for everyone, at a position, at an entity.
   - **Ambiences:** looping area sounds near a trigger zone (the trigger module exists).
   - **Voice lines:** a line plus a subtitle, linked to the cutscene dialogue track.
   - `playsound` / `stopsound` and their limits. Also look at **data-driven jukebox songs**: the `jukebox_song`
     registry. Check on the wiki whether it exists in 26.3, and judge whether it is useful for music. Also: music discs,
     the vanilla music that must be silenced.
   - Give the **public function API** (`function mapcraft:sound/…`) as a list, with each function's arguments.
   - What changes in the current `MC_Music` runtime.
5. **Links with the other modules:**
   - cutscenes: sound and dialogue tracks picking from this module;
   - triggers: play or stop on enter;
   - events.
6. **Data model:**
   - the new `mapcraft.yaml` section;
   - the **migration** from `music:`. A rename or removed field is a breaking change: either keep `version: 1` with a
     migration in `parseMap`, as the cutscene migration does, or `version: 2`. Argue for one choice; the user decides.
   - The builtin's new name and its route, and what the rename touches (`builtin` registry, routes, lang, palette,
     site docs).
7. **Feasibility table**:
   - per function: effort (S/M/L), risks, and what only an in-game test can verify;
   - a **recommended first slice**;
   - **open questions** for the user.

**Rules for facts:**
- Every Minecraft behaviour you rely on is either cited from minecraft.wiki (the page name) or marked **unverified**.
- Never guess field names.
- A server probe can check commands and data (the method is in `docs/prompts/datapack.md`). What can only be heard in a
  client goes to the user's TODO list.

**Then stop.** Give the user a short summary in French: main choices, first slice, open questions. Wait for their
answers before step 2.

## Step 2: interface mockups (after the go)

- **Several mockups (3 or more), clearly different**, as **local HTML files** in `docs/design/sound-mockups/`, with an
  `index.html` that compares them. **Never Claude Artifacts.**
- Reuse the approach of `docs/design/cutscene-mockups/`:
  - a `shared.css` that copies the app tokens from `app/src/ui/tokens.css`, light and dark themes following the OS;
  - a `shared.js` with the sample data and the interactions.
- The visual references are the app's house style:
  - the Reka UI kit in `app/src/ui/`;
  - the rebuilt cutscene editor;
  - the user's direction: sober chrome, follow the OS, **Godot-like density**.
- At least one mockup follows **Godot's editor layout** closely: a file tree, an inspector, and a bottom audio panel
  (buses or playlists). The other mockups explore lighter options, still just as complete.
- Mockups use **realistic sample data**: a story map with about 40 sounds (themes, voice lines in French, footsteps,
  doors, ambiences).
- They show the main flows:
  - import a batch of files;
  - group and find sounds;
  - edit a sound event and its variants;
  - preview a sound;
  - see where a sound is used (cutscenes, triggers);
  - set up a music playlist or area.
- Interactions are faked in JS: selection, filters, tabs, a fake player with a moving playhead. Nothing is saved.
- Check every page yourself:
  - screenshot it with headless Edge (Chrome headless doesn't work on this machine):
    `"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --disable-gpu --user-data-dir=<scratch>\edg --window-size=1440,820 --screenshot=<scratch>\m.png "file:///J:/mapcraft/docs/design/sound-mockups/<page>.html"`;
  - **read the PNGs**, and fix overlaps and overflows before you show them.
- End with a short French message: what each mockup bets on, its pros and cons, and your recommendation.

## Rules

- No app, datapack or generator code in this conversation. Only the two deliverables, plus probes in
  `.cache/probe/<name>/` if you need them.
- **Commit the deliverables** when each step is done:
  - with `git commit -m "docs(design): …" -- <paths>` (pathspec always);
  - lowercase imperative, ≤ 72 chars;
  - **no `Co-Authored-By` and no "Generated with"**.
- **Never:**
  - push;
  - `git add -A`;
  - touch `old/`, `test_datapack/`, `.claude/`, `docs/prompts/`, `.agents/skills/mapcraft-build/` or `.gitignore`;
  - stage the user's other uncommitted changes (check `git status` first).
- Files are UTF-8: no `?` in place of `é`, `·` or `à`.
