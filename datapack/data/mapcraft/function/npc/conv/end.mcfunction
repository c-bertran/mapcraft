# Ends the talk of @s (its entities tagged mine): camera back, player released.
# No blank lines here: they would show an empty chat box for 10 s; the talk lines fade on their own
# Last, the map's npc.end flows run (the NPC id is kept aside: a flow may start another talk)
execute store result storage mapcraft:npc e.n int 1 run scoreboard players get @s MC_NpcTalk
execute store result score #end MC_Npc run scoreboard players get @s MC_NpcTalk
execute if entity @s[tag=mapcraft.npc.cine] run function mapcraft:npc/cine/stop
attribute @s minecraft:movement_speed modifier remove mapcraft:npc
attribute @s minecraft:jump_strength modifier remove mapcraft:npc
clear @s minecraft:paper[custom_data~{mapcraft_npc:1b}]
# under the world first: the double dies there, its fall and death particles out of sight
execute as @e[tag=mapcraft.npc.conv,tag=mapcraft.npc.mine] at @s run tp @s ~ -1000 ~
kill @e[tag=mapcraft.npc.conv,tag=mapcraft.npc.mine]
tag @s remove mapcraft.npc.talking
tag @s remove mapcraft.npc.reply
tag @s remove mapcraft.npc.f
tag @s remove mapcraft.npc.fw
tag @s remove mapcraft.npc.bw
tag @s remove mapcraft.npc.sneak
tag @s remove mapcraft.npc.jump
tag @s remove mapcraft.npc.left
scoreboard players set @s MC_NpcTalk 0
scoreboard players set @s MC_NpcPend -1
title @s actionbar ""
execute if score #end MC_Npc matches 1.. run function mapcraft:built_in/npc/ended with storage mapcraft:npc e
