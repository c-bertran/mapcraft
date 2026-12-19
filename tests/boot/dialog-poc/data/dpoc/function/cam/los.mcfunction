# Clear until close to the speaker (distance is to the feet, the eyes are 1.6 above)
execute if entity @e[tag=dpoc.S,distance=..1.9] run return 1
scoreboard players remove #los dpoc_v 1
execute if score #los dpoc_v matches ..0 run return 0
execute unless block ~ ~ ~ #dpoc:pass run return 0
execute positioned ^ ^ ^0.4 run return run function dpoc:cam/los
