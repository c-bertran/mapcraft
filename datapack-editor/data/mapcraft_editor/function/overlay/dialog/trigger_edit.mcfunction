# Args: id x1 y1 z1 x2 y2 z2. As the player, at the player: Trigger mode with both corners placed on trigger <id>'s zone (selection step 4,
# walk to a corner and click to move it); the Trigger GUI button then sends `set-zone <id>` instead of creating a trigger (trigger/create).
execute unless entity @s[tag=MC_Edit] run return run tellraw @s {"translate":"MC.gui.trigger.edit.cursor","fallback":"Hold the cursor to edit the zone","color":"red"}
$scoreboard players set @s MC_TriggerEdit $(id)
tag @s remove Copy
tag @s remove CopyZoneCreate
# Mode tags first: cursor/summon colours the corners from them
function mapcraft_editor:built_in/gui/menu/action/trigger
function mapcraft_editor:built_in/box/clear
execute as @e[type=item_display,tag=Cursor] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run kill @s
scoreboard players set @s MC_CursorClick 0
$execute positioned $(x1) $(y1) $(z1) run function mapcraft_editor:built_in/cursor/summon
scoreboard players set @s MC_CursorClick 1
$execute positioned $(x2) $(y2) $(z2) run function mapcraft_editor:built_in/cursor/summon
scoreboard players operation #cursor_owner MC_Calc = @s MC_PlayerID
execute as @e[type=item_display,tag=Cursor] if score @s MC_CursorTemp = #cursor_owner MC_Calc run tag @s remove Allowed_Movement
$scoreboard players set @s MC_CursorX1 $(x1)
$scoreboard players set @s MC_CursorY1 $(y1)
$scoreboard players set @s MC_CursorZ1 $(z1)
$scoreboard players set @s MC_CursorX2 $(x2)
$scoreboard players set @s MC_CursorY2 $(y2)
$scoreboard players set @s MC_CursorZ2 $(z2)
scoreboard players set @s MC_CursorClick 4
