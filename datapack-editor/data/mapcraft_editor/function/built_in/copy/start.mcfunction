# Run as the player (from fill/main, type 3): the selection in storage mapcraft_editor:job new becomes a copy+paste job.
# Source box = selection, anchor = selection corner 1, paste position = the copy cursor; rotation = copy angle - start angle.
data modify storage mapcraft_editor:copy new set value {}
data modify storage mapcraft_editor:copy new merge from storage mapcraft_editor:job new
data modify storage mapcraft_editor:copy new.dim set from entity @s Dimension
execute store result storage mapcraft_editor:copy new.slot int 1 run scoreboard players get @s MC_EditorSlot
execute store result storage mapcraft_editor:copy new.ax int 1 run scoreboard players get @s MC_CursorX1
execute store result storage mapcraft_editor:copy new.ay int 1 run scoreboard players get @s MC_CursorY1
execute store result storage mapcraft_editor:copy new.az int 1 run scoreboard players get @s MC_CursorZ1
execute store result storage mapcraft_editor:copy new.px int 1 run scoreboard players get @s MC_CopyX1
execute store result storage mapcraft_editor:copy new.py int 1 run scoreboard players get @s MC_CopyY1
execute store result storage mapcraft_editor:copy new.pz int 1 run scoreboard players get @s MC_CopyZ1
# Quarter turns clockwise (GUI +90 = clockwise_90)
scoreboard players operation #a MC_Calc = @s MC_CopyCPAngle
scoreboard players operation #a MC_Calc -= @s MC_CopySTAngle
scoreboard players set #c MC_Calc 90
scoreboard players operation #a MC_Calc /= #c MC_Calc
scoreboard players add #a MC_Calc 4
scoreboard players set #c MC_Calc 4
scoreboard players operation #a MC_Calc %= #c MC_Calc
execute store result storage mapcraft_editor:copy new.rot int 1 run scoreboard players get #a MC_Calc
data modify storage mapcraft_editor:copy new.cut set value 0
execute if entity @s[tag=Cut] run data modify storage mapcraft_editor:copy new.cut set value 1
function mapcraft_editor:built_in/undo/copy
