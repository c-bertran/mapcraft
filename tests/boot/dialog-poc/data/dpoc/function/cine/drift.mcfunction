scoreboard players set #drift dpoc_v 0
data merge entity @e[type=minecraft:item_display,tag=dpoc.cam,limit=1] {teleport_duration:59}
execute as @e[type=minecraft:item_display,tag=dpoc.cam] at @s run tp @s ^ ^ ^0.2
