# Cutscene animation track: design proposal (C7)

Status: proposal. Nothing here is built. The user picks the options, then the build implements them.
Target: Minecraft Java 26.3 only. Branch `v3`.

Read with:
- `cutscene-followups-plan.md`, decision C-D5 (tracks are additive YAML fields, still `version: 1`);
- `cutscene-sequencer-plan.md` §2 (data), §3 (runtime), §4 (generator).

## 0. Where we start

What exists today, and what this proposal builds on:

- An actor is one vanilla entity. `tick/<t>` summons it with
  `execute positioned … rotated … summon <entity> run function …/actor/<aid>/spawn`.
- The app precomputes one pose per tick for each actor: `storage mapcraft:cutscene actors.c<id>.a<aid>`, entries
  `{p:"x y z yaw pitch"}`.
- Each tick, the camera runs `actor/tick` as every actor of its instance. `actor/tick` reads the actor's scores
  (`MC_CutsceneNum`, `MC_CutsceneActor`, `MC_CutsceneTick`) and runs `tp @s $(p)` through `actor/frame` and `tp`.
- Past `MC_CutsceneLen`, `actor/remove` kills the actor. `finish` and the orphan pass clean up the rest.
- `*_display` actors get `teleport_duration:3`, so the client slides them between tick poses.
- `tick/<t>` runs **as the camera, at the camera**. One-shot events in it run as each viewer.

Key point for this design: **every entity that carries the same `MC_CutsceneId`, `MC_CutsceneNum` and
`MC_CutsceneActor` scores, plus the `mapcraft.cutscene.actor` tag, follows the same frame track and is removed with
it.** The current runtime already moves N entities along one track if the generator spawns N entities for one actor.
This is what makes rigs cheap to add (§2).

## 1. What the user can animate

### 1.1 Vanilla mobs

| What | How | Smooth? | Status |
|---|---|---|---|
| Body position and yaw | Existing actor keys (`tp` every tick) | Mobs: the client lerps entity moves over a few ticks. Displays: `teleport_duration:3` | Built |
| Head pitch | `tp` pitch, already in the keys | Probably, like body moves | **Unverified**: whether a `NoAI` mob shows the pitch |
| Head yaw apart from the body | No saved head-yaw field exists (`Rotation` is the only one) [wiki: Entity format] | — | **Not possible** with NBT. Whether `tp` turns the head with the body is already a User TODO (sequencer plan §9) |
| Held items, armor | `data merge entity @s {equipment:{mainhand:{id:"…",count:1}}}`. Slots: `head chest legs feet mainhand offhand body saddle` [wiki: Entity format] | Snaps | Field names from the wiki, **not probed on 26.3** |
| Sleeping | `sleeping_pos` int array on mobs [wiki]. Without a bed at that spot the result is unknown | Snaps | **Unverified** |
| Sitting (cat, wolf, parrot…), fox crouch / sit / sleep, panda states | Per-entity NBT | Snaps | Field names **unverified** on 26.3: the wiki page read does not list them. Probe before the UI offers them |
| Sneaking | Players only. Not settable on mobs | — | Not possible, except the mannequin below |

**Mannequin** (`minecraft:mannequin`, added in 1.21.9) [wiki: Mannequin]:
- A player-shaped entity with a skin from `profile`, `hidden_layers`, `main_hand`, `immovable`, `description`,
  `hide_description`.
- `pose`: `standing`, `crouching`, `swimming`, `fall_flying`, `sleeping`.
- It holds items and wears armor.
- It is the best "human" actor without a rig: sneak, sleep and swim are one `data merge`.
- **Unverified**: whether a pose change animates or snaps; whether a `profile` swap (for a face) shows at once or
  waits for a skin download; whether `NoAI` applies (the wiki lists it as an exception, wording unclear).

**Armor stand** [wiki: Armor Stand]:
- `Pose:{Head:[x,y,z], Body, LeftArm, RightArm, LeftLeg, RightLeg}`, in degrees. Plus `ShowArms`, `Small`,
  `Invisible`, `NoBasePlate`, `Marker`.
- The wiki does not say whether Java poses interpolate. Assume they **snap**: a smooth arm swing needs one
  `data merge` per tick (or every 2 ticks), with the pose sampled by the app.
- An invisible armor stand with `ShowArms` and items on its head and hands was the classic "rig" before display
  entities. It still works but is limited to 6 joints, fixed pivots and a small set of item positions.

### 1.2 Display-entity rigs

A "character" made of several `item_display` or `block_display` parts:
- each part has a parent, a pivot and a model;
- the app computes each part's `transformation` from the bone rotations (forward kinematics);
- the client interpolates `transformation` over `interpolation_duration` ticks.

This gives free pivots, any number of bones, any scale, and smooth motion with few commands. It needs models: vanilla
blocks (no assets), vanilla items (no assets), or the user's own item models (their resource pack). See §2.

## 2. Rig proposal

### 2.1 Definition in the app

A rig is defined once, at the map level, and used by any number of actors.

- **Parts**: `id` (a short name such as `head`), `parent` (another part id, or none for the root bone),
  `pivot` (x y z in blocks, in the rig's own space, feet at 0 0 0, facing +Z), and what it shows:
  - `block: <block state>` → a `block_display` (vanilla block, no assets);
  - `item: <item id>` with optional `model: <ns:id>` → an `item_display` with the `minecraft:item_model` component
    (the user's model, from their resource pack).
- **Rest offset**: `offset` (x y z) and `scale` (x y z) place the model relative to its pivot at rest.
- **Bones** are the parts themselves: one rotation per part, around its pivot, inherited by its children.
- No 3D rig editor in the first versions. The form is a table of parts. The 3D view (phase 4) can show the rig later.
- Later option (L): import the hierarchy and pivots from a Blockbench `.bbmodel` file (its groups have `origin` and
  `rotation`). Mapcraft must not depend on third-party Blockbench plugins.

Pivot compensation, done by the generator:
- an `item_display` rotates around the model's centre; a `block_display` around its north-west-bottom corner
  [wiki: Display]. The generator folds this into `translation`, so the user only gives the pivot.
- How the item model's `display` transforms combine with `item_display` mode (`none`, `fixed`, `head`…) is
  **unverified**. Use one mode for all parts (proposal: `fixed`) and calibrate in game.

### 2.2 Spawn and motion in the runtime

**Option A, recommended: every part is an actor entity on the shared track.**
- `tick/<from>` summons every part at the actor's spawn pose. Each part's spawn function sets the same scores as a plain
  actor, the `mapcraft.cutscene.actor` tag, a part tag (`mapcraft.cutscene.p.<part>`), its model and its rest
  `transformation`.
- The existing `actor/tick` moves each part to the actor's pose every tick (`tp`, `teleport_duration:3`). All parts
  share one position and yaw: the rig's origin. The bones live only in `transformation`, which the client applies in the
  entity's own frame, after its yaw. **Unverified on 26.3**: this order (yaw, then transformation) is the usual reading,
  but must be seen in game.
- Removal, `finish` and orphan cleanup work as they do now.
- **Runtime changes: none** for motion. The generator does all the work.
- Cost: each part runs `actor/tick` (about 7 commands, one macro). A 10-part rig ≈ 70 commands per tick.

**Option B: parts ride an invisible root.**
- One root `item_display` runs `actor/tick`. Parts are its passengers and follow without a command.
- Cost: about 7 commands per tick per rig, whatever the part count.
- Risks, all **unverified**:
  - whether passengers of a vehicle that has `teleport_duration` slide with it or jump each tick;
  - passengers do not take the vehicle's yaw, so the root yaw would have to go into every part's `transformation`;
  - the passenger offset of a display vehicle.
- Choose B only if a probe shows smooth riding and A is too slow.

**Option C: a single macro per rig that teleports all parts** (`execute as @e[tag=…part,…] run tp @s <pose>`).
- Same smoothness as A, about 2 + P commands per tick instead of 7P.
- Needs a small runtime change (a part tag and a second loop). Keep it as the optimisation for A if a bench needs it.

### 2.3 Bone motion: `transformation` + `interpolation_duration` versus per-tick

**Recommended: sampled interpolation.**
- The app samples the bone keys every `step` ticks (default 4), computes each part's world transform in the rig space,
  and writes at each sample tick one line per moved part:
  `execute as @e[tag=mapcraft.cutscene.p.<part>,…scores…] run data merge entity @s {transformation:{…},interpolation_duration:<step>,start_interpolation:0}`.
- The client then interpolates for `step` ticks. Between samples there are no commands.
- The client interpolates each part's decomposed transform on its own (translation and scale linearly, rotations
  between the two quaternions). A child in a chain then moves on a chord, not on the arc. A small `step` keeps the error
  small. Easing (`ease_in`…) is applied by the app when it samples; the client segment itself is linear.
- `start_interpolation:0`: the wiki says it is the game time when interpolation starts, and that a negative value means
  "now"; an older note says 0 means the next client tick after the update. Use `0` or `-1`; **the exact behaviour on
  26.3 must be checked in game** (the PLAN-v3 probe only read the field back).
- Parts that do not move between two samples get no line.
- The maximum `interpolation_duration` is **unverified** (`teleport_duration` is clamped to 59 [probe]).

**Per-tick `transformation` with no interpolation**: exact arcs, but P commands every tick and visible 20 Hz stepping on
a high-refresh screen. Not recommended.

**Per-tick `tp` of each part to a world pose**: possible only for translation and yaw/pitch (no roll, no pivots).
Not suited to bones.

### 2.4 Cost in entities and commands

| Rig | Entities | Motion commands per tick (A) | Bone commands per tick, step 4 |
|---|---|---|---|
| 6 parts (head, body, 2 arms, 2 legs) | 6 | ≈ 42 | ≤ 1.5 average |
| 10 parts (+ eyes, mouth, hands) | 10 | ≈ 70 | ≤ 2.5 average |
| 3 rigs of 10 parts | 30 | ≈ 210 | ≤ 7.5 average |

A tick runs thousands of commands without trouble, so these numbers are small. The real limits are elsewhere:
- each part is one entity, visible within its `view_range`;
- the storage frames are per actor, not per part, so `init` does not grow with the part count;
- `tick/<t>` files: one file per sample tick that has bone changes. A 60 s cutscene with step 4 has up to 300 files.

The cutscene bench (`chore(cutscene): bench the world pipeline`) can be extended to measure a 3-rig cutscene.

### 2.5 Resource-pack assets

- **Block rigs** (`block_display` of vanilla blocks) need **no assets**. Good for tests, prototypes and blocky
  characters.
- **Vanilla items** as parts need no assets.
- **Custom parts** need the user's own resource pack:
  - one item model definition per part, in `assets/<ns>/items/<name>.json`, of type `minecraft:model`. The Mapcraft
    pack already uses this format (`resource-pack/assets/mapcraft/items/pointer.json`);
  - the part's model JSON and its textures, made by the user (for example in Blockbench).
- The entity shows it through the `minecraft:item_model` component on any base item (proposal: `minecraft:paper`).
  An alternative is `custom_model_data` strings with a `select` case, as `resource-pack/assets/minecraft/items/glass.json`
  already does for the brushes. `item_model` is simpler: one file per model, no shared override file.
- **The Mapcraft repo ships no rig assets**, no vanilla textures and no third-party models. At most it ships a block-only
  sample rig in `tests/sample-map/`.

## 3. Eyes and lips

### 3.1 Options

| Option | How | Assets | Notes |
|---|---|---|---|
| **Model swap on a face part** (recommended) | One `item_display` part per face (or per eye pair and per mouth). A key sets `item.components."minecraft:item_model"` to another model: `face/closed`, `face/open`, `face/wide`, `eyes/blink` | User: one model + texture per state | Instant swap, no interpolation: right for blinks and mouths. One `data merge` per change |
| Swap through `custom_model_data` strings | Same, with one `select` item definition and string cases | User: same textures, one definition file | Fewer files, one shared file to edit |
| Texture-only swap | Not possible with one model: textures are fixed per model. Each texture needs its own model JSON (a 3-line child model) | User | Same as the model swap in practice |
| Player head part | A `player_head` item with a `profile` per expression | User: one skin per expression, uploaded to Mojang | Each expression is a whole skin. Online texture fetch, **unverified** offline and for delay. Not recommended |
| Mannequin `profile` swap | Change the whole skin per expression | Same as above | **Unverified** delay. Not recommended |
| Scaled `block_display` eyelids | Two thin blocks scaled from 0 to full height with interpolation | None | A true animated blink with no assets. Works only on blocky faces |

### 3.2 Driving the face

- **By keys**: a face key `{t, part, model}` on the actor. Simple and exact. The user places blinks and mouth shapes on
  the timeline.
- **Auto blink**: the generator adds a blink every `blink` seconds (with a fixed, deterministic jitter so the
  output is stable for snapshots), 3 ticks closed.
- **Lips from the dialogue track** (needs C5):
  - a dialogue line whose `speaker` matches the actor (proposal: the actor's `name`) drives that actor's mouth for its
    `duration`;
  - the generator walks the text: a vowel opens the mouth (`wide` for `a`, `o`; `open` for the others), a consonant
    half-closes it, a space or punctuation closes it, each character spread evenly over the duration with a minimum of
    2 ticks per shape;
  - no phoneme analysis. It reads as "talking", not as lip sync. It works the same in French and English.
- Keys always win over the derived shapes in the same tick.

### 3.3 Who provides the textures

The user, in their own resource pack. Mapcraft ships nothing for faces. The docs page explains the expected models
(`closed`, `open`, `wide`, `blink`) and links the item-model docs. The `block_display` eyelid option needs no assets.

## 4. Data model (additive, `mapcraft.yaml` stays `version: 1`)

All fields are optional. Old files load unchanged. Validation stays `strictObject`.

```yaml
rigs:                                   # new, top level, optional, default []
  - id: 1
    name: Golem
    parts:
      - { id: body, block: 'minecraft:mossy_cobblestone', pivot: [0, 0.8, 0], offset: [-0.4, 0, -0.25], scale: [0.8, 1.2, 0.5] }
      - { id: head, parent: body, item: 'minecraft:paper', model: 'mymap:golem/head', pivot: [0, 2.0, 0] }
      - { id: mouth, parent: head, item: 'minecraft:paper', model: 'mymap:golem/mouth_closed', pivot: [0, 2.1, 0.26] }
      - { id: arm_r, parent: body, block: 'minecraft:stone', pivot: [-0.5, 1.9, 0], offset: [-0.2, -1.1, -0.1], scale: [0.2, 1.1, 0.2] }

cutscenes:
  - id: 1
    actors:
      - id: 1
        name: Garde
        entity: minecraft:armor_stand
        keys: [ … ]                     # unchanged
        states:                         # slice 1: SNBT merged into the actor at t (see §6)
          - { t: 2, data: '{Pose:{RightArm:[-90f,0f,0f]}}' }
          - { t: 3, data: '{equipment:{mainhand:{id:"minecraft:bell",count:1}}}' }
      - id: 2
        name: Golem
        entity: minecraft:item_display  # ignored when rig is set: parts are summoned instead
        rig: 1                          # optional: id of a rig above
        keys: [ … ]                     # the rig origin: feet, yaw
        bones:                          # optional, needs rig
          - { t: 0, part: arm_r, rx: 0, ry: 0, rz: 0, transition: linear }
          - { t: 1.5, part: arm_r, rx: -80, ry: 0, rz: 10, transition: ease_out }
        face:                           # optional, needs rig (or an item_display actor: part omitted)
          keys:
            - { t: 4, part: mouth, model: 'mymap:golem/mouth_open' }
          blink: 0                      # seconds between auto blinks, 0 = off (default)
          eyes: { part: eyes, open: 'mymap:golem/eyes', closed: 'mymap:golem/eyes_closed' }   # needed when blink > 0
          lips: { part: mouth, closed: 'mymap:golem/mouth_closed', open: 'mymap:golem/mouth_open', wide: 'mymap:golem/mouth_wide' }  # needs the dialogue track
```

Validation rules (proposal):
- `states[].data`: same rule as actor `data` (`{…}`), and it must not contain `Tags`, `Pos`, `Rotation` or `UUID`
  (they would drop the actor tag or fight the per-tick `tp`).
- `rig` must name an existing rig. `bones[].part` and `face.*.part` must name a part of that rig.
- Part ids: `^[a-z0-9_]+$`, unique in the rig. `parent` must exist and the parents must not loop.
- A part has exactly one of `block` or `item`. `model` needs `item`.
- `model`: `^[a-z0-9_.-]+:[a-z0-9_./-]+$`.
- Bone rotations in degrees, x y z applied in a fixed order (proposal: Z, then X, then Y, Blockbench's order;
  **to be confirmed** against a `.bbmodel` if the import is built).

## 5. Feasibility

Effort: S = under a day, M = 1–3 days, L = more. All efforts include tests and docs.

| Feature | Effort | Risks | Only an in-game test can verify |
|---|---|---|---|
| Mob head pitch / yaw | S (none for pitch: already in keys) | No head-yaw field exists; yaw follows the body or not | Whether a `NoAI` mob shows `tp` pitch and turns its head with `tp` yaw |
| Mob poses and held items (`states`) | S | Per-entity field names change between versions; `data merge` on bad fields fails silently | That each offered field works on 26.3 (equipment, `sleeping_pos`, sitting fields, mannequin `pose`) |
| Armor stand pose | S snapping (`states`), M smooth (per-tick sampled `Pose`) | Cost of a merge per tick per stand | Whether pose changes snap or interpolate on the client |
| Rig bones | L | Interpolation order, item pivot calibration, chord error on chains, many `tick/<t>` files | Yaw-then-transformation order; `start_interpolation` 0 vs -1 timing; smooth part motion with `teleport_duration:3`; item display mode offsets |
| Eyes (blink) | S on top of `states` or rigs; M for auto blink | User must make the models | That an `item_model` swap shows the same tick, without a flicker |
| Lips | M, after C5 dialogue and the face part | Looks like "talking", not real sync; tied to the dialogue speaker naming | That 2-tick mouth swaps read well at normal speed |

## 6. Recommended first slice

**Actor state keys.** Each actor gets an optional `states` list: `{t, data}`. At tick `t` the actor's entity runs
`data merge entity @s <data>`.

Why this first:
- small: schema, one generator loop, one inspector form and timeline row; **no runtime change**;
- covers most of §1.1 at once: armor stand poses (snapping), mannequin `pose`, held items and armor, sitting and
  sleeping fields where they work;
- covers simple faces too: an `item_display` actor that shows the user's head model can swap
  `item.components."minecraft:item_model"` on keys — a talking head, with no rig;
- it is the building block for rigs (bones and faces are generated `data merge` lines in the same `tick/<t>` files).

Generator line, in `tick/<t>` (runs as the camera, so it selects the actor by scores):
`execute as @e[tag=mapcraft.cutscene.actor] if score @s MC_CutsceneId = #id MC_CutsceneId if score @s MC_CutsceneActor matches <aid> run data merge entity @s <data>`.
It is written after the spawn line of the same tick, so a state at the spawn tick applies. A state outside the actor's
window is dropped with a comment line, like late events.

Then, in order, if the user wants them:
1. Lips and auto blink on an `item_display` actor (after C5), with the `face` block, `part` omitted.
2. Rigs, option A, with block parts first (no assets), then item parts.
3. Smooth armor stand poses (sampled `Pose`), only if the user asks.

Probe first, before slice 2 (rigs): one `.cache/probe/` pack that spawns a 3-part block rig moved by `tp` with
`teleport_duration:3` and a bone interpolated with `interpolation_duration:4`. The server side only proves the data is
accepted; the look is a User TODO.

### Task split for the first slice

Shorthands as in `cutscene-followups-plan.md`.

| ID | Title | Model · agent | Scope | Deps | Accept |
|---|---|---|---|---|---|
| A1 | Schema: actor `states` | sonnet · GP | `app/src/core/mapFile.ts`, `app/src/core/mapFile.test.ts` | — | TEST + LINT; a file without `states` parses unchanged; `Tags`/`Pos`/`Rotation`/`UUID` in `data` rejected |
| A2 | Generator: state lines in `tick/<t>` | sonnet · GP | `app/src/core/gen/cutscene.ts` (+ test, snapshots), `tests/boot/cutscene-fixture.ts`, `tests/boot/mapcraft-tests/data/mapcraft-data/**`, `tests/sample-map/mapcraft.yaml` | A1 | TEST + SAMPLE; unit tests: state after spawn in the same tick, state outside the window dropped with a comment, frame gets `e:1b` |
| A3 | Boot case: a state applies at its tick | sonnet · GP | `tests/boot/mapcraft-tests/data/t/function/**` | A2 | FUNC ≥ baseline + 1, no FAIL (an armor stand actor of cutscene 77 has its `Pose` after the state tick) |
| A4 | UI: states row and form | sonnet · GP | `app/src/builtin/cutscene/**` | A1 | TEST + LINT; a "States" sub-row per actor on the timeline, a form with time and an SNBT textarea, strings in `en-US` and `fr-FR` |
| A5 | Docs: states, with mob, mannequin, armor stand and talking-head examples | sonnet · GP | the editor doc pages | A2, A4 | site build; every example marked tested in game or not |

Parallel groups: A1, then A2 ∥ A4, then A3 and A5. A4 and C5/C6 share `app/src/builtin/cutscene/**`: run A4 after C6, or
in the same sequence.

## 7. User TODOs (in game, after the first slice)

- An armor stand actor with a `Pose` state: the arm moves at the right time. Does it snap or slide?
- A mannequin actor with `pose: crouching`, then `sleeping`.
- An `item_display` actor with two `item_model` states: the swap is instant, with no flicker.
- A villager actor with a `tp` pitch key: does the head tilt?

## 8. Open questions for the user

1. Is the first slice (generic SNBT `states`) the right start, or do you want rigs first?
2. Rigs: option A (simple, no runtime change, ≈ 7 commands per part per tick) or a probe of option B (riding) first?
3. Lips: should the dialogue `speaker` match the actor's `name`, or should a dialogue line carry an `actor` id?
4. Rig definitions: a table form in the app only, or also a Blockbench `.bbmodel` import (L)?
5. Should the app offer a short list of known pose fields per entity (needs a probe per field), or only free SNBT?
