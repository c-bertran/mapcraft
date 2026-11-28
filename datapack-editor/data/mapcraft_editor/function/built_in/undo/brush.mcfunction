# Run as the cursor at the cursor, from paintbrush/main (#bw = brush width): back up the cube the next dab can touch (x,z +-r, y 0..2r above the cursor).
# The undo chunk is forceloaded while the player draws (switch_allowed_tag), so this clone is immediate. One level = the last dab.
data modify storage mapcraft_editor:undo new set value {}
execute store result storage mapcraft_editor:undo new.id int 1 run scoreboard players get @s MC_CursorTemp
execute store result storage mapcraft_editor:undo new.slot int 1 run scoreboard players get #slot MC_Calc
data modify storage mapcraft_editor:undo new.dim set from entity @s Dimension
scoreboard players remove #bw MC_Calc 1
scoreboard players set #c2 MC_Calc 2
scoreboard players operation #bw MC_Calc /= #c2 MC_Calc
execute store result score #ux1 MC_Calc run data get entity @s Pos[0]
execute store result score #uy1 MC_Calc run data get entity @s Pos[1]
execute store result score #uz1 MC_Calc run data get entity @s Pos[2]
scoreboard players operation #ux2 MC_Calc = #ux1 MC_Calc
scoreboard players operation #ux2 MC_Calc += #bw MC_Calc
scoreboard players operation #ux1 MC_Calc -= #bw MC_Calc
scoreboard players operation #uz2 MC_Calc = #uz1 MC_Calc
scoreboard players operation #uz2 MC_Calc += #bw MC_Calc
scoreboard players operation #uz1 MC_Calc -= #bw MC_Calc
scoreboard players operation #uy2 MC_Calc = #uy1 MC_Calc
scoreboard players operation #uy2 MC_Calc += #bw MC_Calc
scoreboard players operation #uy2 MC_Calc += #bw MC_Calc
execute store result storage mapcraft_editor:undo new.x1 int 1 run scoreboard players get #ux1 MC_Calc
execute store result storage mapcraft_editor:undo new.x2 int 1 run scoreboard players get #ux2 MC_Calc
execute store result storage mapcraft_editor:undo new.y1 int 1 run scoreboard players get #uy1 MC_Calc
execute store result storage mapcraft_editor:undo new.y2 int 1 run scoreboard players get #uy2 MC_Calc
execute store result storage mapcraft_editor:undo new.z1 int 1 run scoreboard players get #uz1 MC_Calc
execute store result storage mapcraft_editor:undo new.z2 int 1 run scoreboard players get #uz2 MC_Calc
execute if function mapcraft_editor:built_in/undo/prep run function mapcraft_editor:built_in/undo/save with storage mapcraft_editor:undo new
