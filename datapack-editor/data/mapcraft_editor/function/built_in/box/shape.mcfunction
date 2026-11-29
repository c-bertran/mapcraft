# Shape fill preview (MC_FillShape 0 Curb / 1 Wall / 2 Wire) over the selection: lines through the centres of the blocks the shape fill places. As the player.
execute store result storage mapcraft_editor:box shape.id int 1 run scoreboard players get @s MC_PlayerID
# Hidden from the GUI ([Hide]); Trigger zones reuse the selection but never fill a shape
execute if entity @s[tag=mapcraft.shape.off] run return run function mapcraft_editor:built_in/box/shape/kill with storage mapcraft_editor:box shape
execute if entity @s[tag=Trigger] run return run function mapcraft_editor:built_in/box/shape/kill with storage mapcraft_editor:box shape
scoreboard players set #s MC_Calc 0
execute if score @s MC_FillShape matches 1..2 run scoreboard players operation #s MC_Calc = @s MC_FillShape
execute store result storage mapcraft_editor:box shape.s int 1 run scoreboard players get #s MC_Calc
# Per axis: 1 / 2 = centres of the first / last block, m = middle of the zone, l = centre-to-centre length
scoreboard players operation #xa MC_Calc = @s MC_CursorX1
scoreboard players operation #xa MC_Calc < @s MC_CursorX2
scoreboard players operation #xb MC_Calc = @s MC_CursorX1
scoreboard players operation #xb MC_Calc > @s MC_CursorX2
scoreboard players operation #t MC_Calc = #xb MC_Calc
scoreboard players operation #t MC_Calc -= #xa MC_Calc
execute store result storage mapcraft_editor:box shape.lx int 1 run scoreboard players get #t MC_Calc
scoreboard players operation #t MC_Calc = #xa MC_Calc
scoreboard players operation #t MC_Calc += #xa MC_Calc
scoreboard players add #t MC_Calc 1
execute store result storage mapcraft_editor:box shape.x1 double 0.5 run scoreboard players get #t MC_Calc
scoreboard players operation #t MC_Calc = #xb MC_Calc
scoreboard players operation #t MC_Calc += #xb MC_Calc
scoreboard players add #t MC_Calc 1
execute store result storage mapcraft_editor:box shape.x2 double 0.5 run scoreboard players get #t MC_Calc
scoreboard players operation #t MC_Calc = #xa MC_Calc
scoreboard players operation #t MC_Calc += #xb MC_Calc
scoreboard players add #t MC_Calc 1
execute store result storage mapcraft_editor:box shape.mx double 0.5 run scoreboard players get #t MC_Calc
scoreboard players operation #ya MC_Calc = @s MC_CursorY1
scoreboard players operation #ya MC_Calc < @s MC_CursorY2
scoreboard players operation #yb MC_Calc = @s MC_CursorY1
scoreboard players operation #yb MC_Calc > @s MC_CursorY2
scoreboard players operation #t MC_Calc = #yb MC_Calc
scoreboard players operation #t MC_Calc -= #ya MC_Calc
execute store result storage mapcraft_editor:box shape.ly int 1 run scoreboard players get #t MC_Calc
scoreboard players operation #t MC_Calc = #ya MC_Calc
scoreboard players operation #t MC_Calc += #ya MC_Calc
scoreboard players add #t MC_Calc 1
execute store result storage mapcraft_editor:box shape.y1 double 0.5 run scoreboard players get #t MC_Calc
scoreboard players operation #t MC_Calc = #yb MC_Calc
scoreboard players operation #t MC_Calc += #yb MC_Calc
scoreboard players add #t MC_Calc 1
execute store result storage mapcraft_editor:box shape.y2 double 0.5 run scoreboard players get #t MC_Calc
scoreboard players operation #t MC_Calc = #ya MC_Calc
scoreboard players operation #t MC_Calc += #yb MC_Calc
scoreboard players add #t MC_Calc 1
execute store result storage mapcraft_editor:box shape.my double 0.5 run scoreboard players get #t MC_Calc
scoreboard players operation #za MC_Calc = @s MC_CursorZ1
scoreboard players operation #za MC_Calc < @s MC_CursorZ2
scoreboard players operation #zb MC_Calc = @s MC_CursorZ1
scoreboard players operation #zb MC_Calc > @s MC_CursorZ2
scoreboard players operation #t MC_Calc = #zb MC_Calc
scoreboard players operation #t MC_Calc -= #za MC_Calc
execute store result storage mapcraft_editor:box shape.lz int 1 run scoreboard players get #t MC_Calc
scoreboard players operation #t MC_Calc = #za MC_Calc
scoreboard players operation #t MC_Calc += #za MC_Calc
scoreboard players add #t MC_Calc 1
execute store result storage mapcraft_editor:box shape.z1 double 0.5 run scoreboard players get #t MC_Calc
scoreboard players operation #t MC_Calc = #zb MC_Calc
scoreboard players operation #t MC_Calc += #zb MC_Calc
scoreboard players add #t MC_Calc 1
execute store result storage mapcraft_editor:box shape.z2 double 0.5 run scoreboard players get #t MC_Calc
scoreboard players operation #t MC_Calc = #za MC_Calc
scoreboard players operation #t MC_Calc += #zb MC_Calc
scoreboard players add #t MC_Calc 1
execute store result storage mapcraft_editor:box shape.mz double 0.5 run scoreboard players get #t MC_Calc
function mapcraft_editor:built_in/box/shape/gate with storage mapcraft_editor:box shape
