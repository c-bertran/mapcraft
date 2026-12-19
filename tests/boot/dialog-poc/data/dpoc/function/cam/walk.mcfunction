# 0.25 block a step, only while the next spot and a 0.3 margin around it are clear
scoreboard players remove #steps dpoc_v 1
execute if score #steps dpoc_v matches ..-1 run return 0
execute unless function dpoc:cam/free run return 0
tp @e[type=minecraft:marker,tag=dpoc.probe] ^ ^ ^0.25
scoreboard players add #got dpoc_v 1
execute positioned ^ ^ ^0.25 run function dpoc:cam/walk
