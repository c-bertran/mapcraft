# Copy box (red) at the paste position, as the player
scoreboard players operation #xa MC_Calc = @s MC_CopyX1
scoreboard players operation #xb MC_Calc = @s MC_CopyX2
scoreboard players operation #ya MC_Calc = @s MC_CopyY1
scoreboard players operation #yb MC_Calc = @s MC_CopyY2
scoreboard players operation #za MC_Calc = @s MC_CopyZ1
scoreboard players operation #zb MC_Calc = @s MC_CopyZ2
data modify storage mapcraft_editor:box cur.k set value "copy"
data modify storage mapcraft_editor:box cur.c set value 16711680
function mapcraft_editor:built_in/box/draw
