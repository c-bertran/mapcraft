# From the listener's head towards the ideal spot (x aside, y up, 1.7 back), stopping before a wall; then the line of sight to the speaker
execute at @e[tag=mapcraft.npc.L,limit=1] facing entity @e[tag=mapcraft.npc.S,limit=1] feet rotated ~ 0 positioned ^ ^1.65 ^ run tp @e[type=minecraft:marker,tag=mapcraft.npc.probe,tag=mapcraft.npc.mine,limit=1] ~ ~ ~
scoreboard players set #steps MC_Npc 8
scoreboard players set #got MC_Npc 0
$execute at @e[tag=mapcraft.npc.L,limit=1] facing entity @e[tag=mapcraft.npc.S,limit=1] feet rotated ~ 0 positioned ^ ^1.65 ^ facing ^$(x) ^$(y) ^-1.7 run function mapcraft:npc/cam/walk
scoreboard players set #ok MC_Npc 0
execute if score #got MC_Npc matches ..2 run return 0
scoreboard players set #los MC_Npc 30
execute store result score #ok MC_Npc at @e[type=minecraft:marker,tag=mapcraft.npc.probe,tag=mapcraft.npc.mine,limit=1] facing entity @e[tag=mapcraft.npc.S,limit=1] eyes run function mapcraft:npc/cam/los
