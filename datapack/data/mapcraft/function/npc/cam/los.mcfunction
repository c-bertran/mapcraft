# Clear up to the speaker (distance is to the feet, the eyes are 1.6 above)
execute if entity @e[tag=mapcraft.npc.S,distance=..1.9] run return 1
scoreboard players remove #los MC_Npc 1
execute if score #los MC_Npc matches ..0 run return 0
execute unless block ~ ~ ~ #mapcraft:npc/camera_pass run return 0
execute positioned ^ ^ ^0.4 run return run function mapcraft:npc/cam/los
