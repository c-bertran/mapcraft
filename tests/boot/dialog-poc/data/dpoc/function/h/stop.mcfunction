tag @s remove dpoc.locked
clear @s minecraft:paper[custom_data~{dpoc:1b}]
item replace entity @s weapon.offhand from entity @e[type=minecraft:item_display,tag=dpoc.off,limit=1] contents
kill @e[tag=dpoc.anchor]
kill @e[tag=dpoc.off]
