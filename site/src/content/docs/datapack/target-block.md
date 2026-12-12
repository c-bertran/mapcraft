---
title: "Targeted block"
description: "Read the coordinates of the block each player is looking at with the Mapcraft editor pack."
---

<span id="targeted-block"></span>This function belongs to the **editor pack**. Mapcraft excludes it from the [exported map](/build/).

## Template

```mcfunction
function mapcraft_editor:built_in/targeted_block/main
```

### Parameters

The function writes three scoreboard values for each player who targets a block.

1. `MC_PlayerTargetX` Block X position
2. `MC_PlayerTargetY` Block Y position
3. `MC_PlayerTargetZ` Block Z position

### In what cases is it useful ?

Use these coordinates to check which block a player is pointing at while editing a map.

## Usage

Call the function once. It checks each player’s line of sight from eye level in one-block steps. It skips blocks in `#mapcraft_editor:air` and records the first other block it finds.

## Example

Update the coordinates and read the X coordinate for the nearest player.

```mcfunction
function mapcraft_editor:built_in/targeted_block/main
scoreboard players get @p MC_PlayerTargetX
```
