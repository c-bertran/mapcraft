# From the listener's head towards the ideal spot (x aside, y up, 1.7 back), stopping before a wall; then the line of sight to the speaker
execute at @e[tag=dpoc.L,limit=1] facing entity @e[tag=dpoc.S,limit=1] feet rotated ~ 0 positioned ^ ^1.65 ^ run tp @e[type=minecraft:marker,tag=dpoc.probe] ~ ~ ~
scoreboard players set #steps dpoc_v 8
scoreboard players set #got dpoc_v 0
$execute at @e[tag=dpoc.L,limit=1] facing entity @e[tag=dpoc.S,limit=1] feet rotated ~ 0 positioned ^ ^1.65 ^ facing ^$(x) ^$(y) ^-1.7 run function dpoc:cam/walk
scoreboard players set #ok dpoc_v 0
execute if score #got dpoc_v matches ..2 run return 0
scoreboard players set #los dpoc_v 30
execute store result score #ok dpoc_v at @e[type=minecraft:marker,tag=dpoc.probe,limit=1] facing entity @e[tag=dpoc.S,limit=1] eyes run function dpoc:cam/los
