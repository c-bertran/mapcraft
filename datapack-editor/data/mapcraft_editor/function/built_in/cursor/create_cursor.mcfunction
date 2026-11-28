# Initialize
bossbar set mapcraft_editor:progress players @s
bossbar set mapcraft_editor:progress visible true
tag @s add MC_Edit
execute unless score @s MC_BrushWidth = @s MC_BrushWidth run scoreboard players set @s MC_BrushWidth 1
execute unless score @s MC_CursorDist = @s MC_CursorDist run scoreboard players set @s MC_CursorDist 0
scoreboard players set @s MC_CursorClick 0

# Summon click interaction (width 1 x height 2 encloses a standing 1.8 / sneaking 1.5 player, eyes inside) + cursor
# Click Detection
summon interaction ~ ~ ~ {width:1f,height:2f,response:0b,Tags:["mapcraft.editor","mapcraft.click","EntityEdition","ClickDetection"]}

execute positioned ~ ~ ~ run scoreboard players operation @e[tag=EntityEdition,tag=ClickDetection,distance=0,limit=1] MC_CursorTemp = @s MC_PlayerID

# Cursor
function mapcraft_editor:built_in/cursor/summon

# Screen GUI
function mapcraft_editor:built_in/cursor/gui
