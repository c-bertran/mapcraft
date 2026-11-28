# In storage mapcraft_editor:undo new {id, slot, x1..z2}: sets X0 X1 Z1 (the player undo area of the buffer dimension: x from slot*2048, z from 1024).
# Returns 0 when the box is above max_block_modifications (one clone) or does not fit the area (2048 wide, 1024 deep): no undo then.
execute store result score #max MC_Calc run gamerule max_block_modifications
execute store result score #uw MC_Calc run data get storage mapcraft_editor:undo new.x2
execute store result score #a MC_Calc run data get storage mapcraft_editor:undo new.x1
scoreboard players operation #uw MC_Calc -= #a MC_Calc
scoreboard players add #uw MC_Calc 1
execute store result score #uh MC_Calc run data get storage mapcraft_editor:undo new.y2
execute store result score #a MC_Calc run data get storage mapcraft_editor:undo new.y1
scoreboard players operation #uh MC_Calc -= #a MC_Calc
scoreboard players add #uh MC_Calc 1
execute store result score #ud MC_Calc run data get storage mapcraft_editor:undo new.z2
execute store result score #a MC_Calc run data get storage mapcraft_editor:undo new.z1
scoreboard players operation #ud MC_Calc -= #a MC_Calc
scoreboard players add #ud MC_Calc 1
scoreboard players operation #n MC_Calc = #max MC_Calc
scoreboard players operation #n MC_Calc /= #uw MC_Calc
scoreboard players operation #n MC_Calc /= #uh MC_Calc
execute if score #ud MC_Calc > #n MC_Calc run return 0
execute if score #uw MC_Calc matches 2049.. run return 0
execute if score #ud MC_Calc matches 1025.. run return 0
scoreboard players set #c2k MC_Calc 2048
execute store result score #a MC_Calc run data get storage mapcraft_editor:undo new.slot
scoreboard players operation #a MC_Calc *= #c2k MC_Calc
execute store result storage mapcraft_editor:undo new.X0 int 1 run scoreboard players get #a MC_Calc
scoreboard players operation #a MC_Calc += #uw MC_Calc
scoreboard players remove #a MC_Calc 1
execute store result storage mapcraft_editor:undo new.X1 int 1 run scoreboard players get #a MC_Calc
scoreboard players add #ud MC_Calc 1023
execute store result storage mapcraft_editor:undo new.Z1 int 1 run scoreboard players get #ud MC_Calc
return 1
