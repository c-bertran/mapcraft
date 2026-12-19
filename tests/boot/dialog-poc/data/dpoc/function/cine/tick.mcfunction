execute if score #drift dpoc_v matches 1 run function dpoc:cine/drift
scoreboard players remove #shot dpoc_v 1
execute if score #shot dpoc_v matches 0 if score #phase dpoc_v matches 3 run function dpoc:goto with storage dpoc:t go
# the goto above may have ended the talk
execute unless entity @s[tag=dpoc.cine] run return 0
execute if score #mode dpoc_v matches 5 run spectate @e[type=minecraft:item_display,tag=dpoc.cam,limit=1] @s
# the camera's eye is the display's position; a standing player's eye is 1.62 above the feet
execute if score #mode dpoc_v matches 6 at @e[type=minecraft:item_display,tag=dpoc.cam,limit=1] rotated as @e[type=minecraft:item_display,tag=dpoc.cam,limit=1] run tp @s ~ ~-1.62 ~ ~ ~
execute unless score #phase dpoc_v matches 3 run function dpoc:h/input
