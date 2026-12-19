scoreboard players remove @s MC_NpcShot 1
execute if score @s MC_NpcShot matches 1.. run return 0
tag @s remove mapcraft.npc.reply
function mapcraft:npc/conv/go
