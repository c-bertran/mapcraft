# Args: id. As the player: Zone mode with free corners (the creation flow, nothing placed); MC_ZoneEdit = -id, so the Zone GUI button then sends `add-box <id>` (zone/create)
execute unless entity @s[tag=MC_Edit] run return run tellraw @s {"translate":"MC.gui.zone.edit.cursor","fallback":"Hold the cursor to edit the zone","color":"red"}
$scoreboard players set @s MC_ZoneEdit -$(id)
tag @s remove Copy
tag @s remove CopyZoneCreate
function mapcraft-editor:built_in/gui/menu/action/zone
function mapcraft-editor:built_in/box/clear
execute as @e[type=item_display,tag=Cursor] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run kill @s
scoreboard players set @s MC_CursorClick 0
function mapcraft-editor:built_in/gui/tab/zone/main
