# #shotof 1: on the NPC over the double (L=double, S=npc); 3: the reverse. Leaves the probe on the camera spot, #q = candidate used.
tag @e remove dpoc.L
tag @e remove dpoc.S
execute if score #shotof dpoc_v matches 1 run tag @e[tag=dpoc.double] add dpoc.L
execute if score #shotof dpoc_v matches 1 run tag @e[tag=dpoc.npc,type=minecraft:mannequin] add dpoc.S
execute if score #shotof dpoc_v matches 3 run tag @e[tag=dpoc.npc,type=minecraft:mannequin] add dpoc.L
execute if score #shotof dpoc_v matches 3 run tag @e[tag=dpoc.double] add dpoc.S
# lateral offset, seen from the listener towards the speaker: same side of the axis for both shots
scoreboard players operation #lat dpoc_v = #side dpoc_v
execute if score #shotof dpoc_v matches 1 run scoreboard players operation #lat dpoc_v *= #m1 dpoc_v
execute store result storage dpoc:cam a.x int 1 run scoreboard players get #lat dpoc_v
# 1 over the shoulder (shortened by walls down to ~0.75 block) | 2 the same, 0.6 higher | 3 point of view | 4 nothing clear
scoreboard players set #q dpoc_v 1
data modify storage dpoc:cam a.y set value 0.0
function dpoc:cam/try with storage dpoc:cam a
execute if score #ok dpoc_v matches 1 run return 1
scoreboard players set #q dpoc_v 2
data modify storage dpoc:cam a.y set value 0.6
function dpoc:cam/try with storage dpoc:cam a
execute if score #ok dpoc_v matches 1 run return 1
scoreboard players set #q dpoc_v 3
execute at @e[tag=dpoc.L,limit=1] facing entity @e[tag=dpoc.S,limit=1] feet rotated ~ 0 positioned ^ ^1.62 ^0.3 run tp @e[type=minecraft:marker,tag=dpoc.probe] ~ ~ ~
scoreboard players set #los dpoc_v 30
execute at @e[type=minecraft:marker,tag=dpoc.probe,limit=1] facing entity @e[tag=dpoc.S,limit=1] eyes if function dpoc:cam/los run return 1
scoreboard players set #q dpoc_v 4
