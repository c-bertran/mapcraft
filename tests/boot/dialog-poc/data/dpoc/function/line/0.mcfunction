tag @s remove dpoc.talking
kill @e[type=minecraft:text_display,tag=dpoc.bubble]
title @s actionbar ""
attribute @s minecraft:movement_speed modifier remove dpoc:freeze
attribute @s minecraft:jump_strength modifier remove dpoc:freeze
execute if entity @s[tag=dpoc.cine] run function dpoc:cine/stop
execute if entity @s[tag=dpoc.locked] run function dpoc:h/stop
execute if score #mode dpoc_v matches 4.. run tellraw @s {text:"— fin de la conversation —",color:"dark_gray",italic:true}
