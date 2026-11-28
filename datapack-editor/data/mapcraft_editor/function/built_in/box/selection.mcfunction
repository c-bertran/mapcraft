# Selection box (white) between the two cursor corners, as the player
scoreboard players operation #xa MC_Calc = @s MC_CursorX1
scoreboard players operation #xb MC_Calc = @s MC_CursorX2
scoreboard players operation #ya MC_Calc = @s MC_CursorY1
scoreboard players operation #yb MC_Calc = @s MC_CursorY2
scoreboard players operation #za MC_Calc = @s MC_CursorZ1
scoreboard players operation #zb MC_Calc = @s MC_CursorZ2
data modify storage mapcraft_editor:box cur.k set value "sel"
data modify storage mapcraft_editor:box cur.c set value 16777215
function mapcraft_editor:built_in/box/draw
