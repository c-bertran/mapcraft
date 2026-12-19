# #shotof 1: on the NPC over the double (listener L = double, speaker S = NPC), 3: the reverse.
# Leaves the probe on the camera spot and #q on the candidate used.
tag @e[tag=mapcraft.npc.L] remove mapcraft.npc.L
tag @e[tag=mapcraft.npc.S] remove mapcraft.npc.S
execute if score #shotof MC_Npc matches 1 run tag @e[type=minecraft:mannequin,tag=mapcraft.npc.double,tag=mapcraft.npc.mine,limit=1] add mapcraft.npc.L
execute if score #shotof MC_Npc matches 1 run tag @e[type=minecraft:mannequin,tag=mapcraft.npc,tag=mapcraft.npc.mine,limit=1] add mapcraft.npc.S
execute if score #shotof MC_Npc matches 3 run tag @e[type=minecraft:mannequin,tag=mapcraft.npc,tag=mapcraft.npc.mine,limit=1] add mapcraft.npc.L
execute if score #shotof MC_Npc matches 3 run tag @e[type=minecraft:mannequin,tag=mapcraft.npc.double,tag=mapcraft.npc.mine,limit=1] add mapcraft.npc.S
# the side offset seen from the listener towards the speaker: both shots on the same side of the axis
scoreboard players operation #lat MC_Npc = #side MC_Npc
execute if score #shotof MC_Npc matches 1 run scoreboard players operation #lat MC_Npc *= #m1 MC_Npc
execute store result storage mapcraft:npc cam.a.x int 1 run scoreboard players get #lat MC_Npc
# 1 over the shoulder (shortened by walls down to ~0.75 block) | 2 the same 0.6 higher | 3 point of view | 4 nothing clear
scoreboard players set #q MC_Npc 1
data modify storage mapcraft:npc cam.a.y set value 0.0
function mapcraft:npc/cam/try with storage mapcraft:npc cam.a
execute if score #ok MC_Npc matches 1 run return 1
scoreboard players set #q MC_Npc 2
data modify storage mapcraft:npc cam.a.y set value 0.6
function mapcraft:npc/cam/try with storage mapcraft:npc cam.a
execute if score #ok MC_Npc matches 1 run return 1
scoreboard players set #q MC_Npc 3
execute at @e[tag=mapcraft.npc.L,limit=1] facing entity @e[tag=mapcraft.npc.S,limit=1] feet rotated ~ 0 positioned ^ ^1.62 ^0.3 run tp @e[type=minecraft:marker,tag=mapcraft.npc.probe,tag=mapcraft.npc.mine,limit=1] ~ ~ ~
scoreboard players set #los MC_Npc 30
execute at @e[type=minecraft:marker,tag=mapcraft.npc.probe,tag=mapcraft.npc.mine,limit=1] facing entity @e[tag=mapcraft.npc.S,limit=1] eyes if function mapcraft:npc/cam/los run return 1
scoreboard players set #q MC_Npc 4
