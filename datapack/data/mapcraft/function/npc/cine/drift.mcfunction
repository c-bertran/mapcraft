tag @s remove mapcraft.npc.drift
data merge entity @e[type=minecraft:item_display,tag=mapcraft.npc.cam,tag=mapcraft.npc.mine,limit=1] {teleport_duration:59}
execute as @e[type=minecraft:item_display,tag=mapcraft.npc.cam,tag=mapcraft.npc.mine,limit=1] at @s run tp @s ^ ^ ^0.2
