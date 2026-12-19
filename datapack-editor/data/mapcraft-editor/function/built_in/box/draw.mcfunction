# Draw/update a box. In: #xa #xb #ya #yb #za #zb (MC_Calc, any order, inclusive block coords), storage mapcraft-editor:box cur.k (sel|copy) and cur.c (RGB int). As the player.
execute store result storage mapcraft-editor:box cur.id int 1 run scoreboard players get @s MC_PlayerID
# sort each axis: a = min, b = max + 1 (far face), l = block count
scoreboard players operation #t MC_Calc = #xa MC_Calc
scoreboard players operation #xa MC_Calc < #xb MC_Calc
scoreboard players operation #xb MC_Calc > #t MC_Calc
scoreboard players operation #t MC_Calc = #ya MC_Calc
scoreboard players operation #ya MC_Calc < #yb MC_Calc
scoreboard players operation #yb MC_Calc > #t MC_Calc
scoreboard players operation #t MC_Calc = #za MC_Calc
scoreboard players operation #za MC_Calc < #zb MC_Calc
scoreboard players operation #zb MC_Calc > #t MC_Calc
scoreboard players add #xb MC_Calc 1
scoreboard players add #yb MC_Calc 1
scoreboard players add #zb MC_Calc 1
execute store result storage mapcraft-editor:box cur.x1 int 1 run scoreboard players get #xa MC_Calc
execute store result storage mapcraft-editor:box cur.y1 int 1 run scoreboard players get #ya MC_Calc
execute store result storage mapcraft-editor:box cur.z1 int 1 run scoreboard players get #za MC_Calc
execute store result storage mapcraft-editor:box cur.x2 int 1 run scoreboard players get #xb MC_Calc
execute store result storage mapcraft-editor:box cur.y2 int 1 run scoreboard players get #yb MC_Calc
execute store result storage mapcraft-editor:box cur.z2 int 1 run scoreboard players get #zb MC_Calc
# label position: x/z center, y one block above the top
scoreboard players operation #t MC_Calc = #xa MC_Calc
scoreboard players operation #t MC_Calc += #xb MC_Calc
execute store result storage mapcraft-editor:box cur.cx double 0.5 run scoreboard players get #t MC_Calc
scoreboard players operation #t MC_Calc = #za MC_Calc
scoreboard players operation #t MC_Calc += #zb MC_Calc
execute store result storage mapcraft-editor:box cur.cz double 0.5 run scoreboard players get #t MC_Calc
scoreboard players add #yb MC_Calc 1
execute store result storage mapcraft-editor:box cur.ty int 1 run scoreboard players get #yb MC_Calc
scoreboard players remove #yb MC_Calc 1
scoreboard players operation #xb MC_Calc -= #xa MC_Calc
scoreboard players operation #yb MC_Calc -= #ya MC_Calc
scoreboard players operation #zb MC_Calc -= #za MC_Calc
execute store result storage mapcraft-editor:box cur.lx int 1 run scoreboard players get #xb MC_Calc
execute store result storage mapcraft-editor:box cur.ly int 1 run scoreboard players get #yb MC_Calc
execute store result storage mapcraft-editor:box cur.lz int 1 run scoreboard players get #zb MC_Calc
function mapcraft-editor:built_in/box/gate with storage mapcraft-editor:box cur
