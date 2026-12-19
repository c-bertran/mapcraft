execute if score @s MC_NpcPend matches 0 run return run function mapcraft:npc/conv/end
execute store result storage mapcraft:npc v.c int 1 run scoreboard players get @s MC_NpcPend
scoreboard players set @s MC_NpcPend -1
function mapcraft:built_in/npc/choice with storage mapcraft:npc v
