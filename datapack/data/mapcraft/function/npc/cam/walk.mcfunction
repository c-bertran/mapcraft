# 0.25 block a step, while the next spot and a 0.3 margin around it are clear
scoreboard players remove #steps MC_Npc 1
execute if score #steps MC_Npc matches ..-1 run return 0
execute unless function mapcraft:npc/cam/free run return 0
tp @e[type=minecraft:marker,tag=mapcraft.npc.probe,tag=mapcraft.npc.mine,limit=1] ^ ^ ^0.25
scoreboard players add #got MC_Npc 1
execute positioned ^ ^ ^0.25 run function mapcraft:npc/cam/walk
