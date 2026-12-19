tag @s remove dpoc.cine
execute if score #mode dpoc_v matches 5 run function dpoc:cine/a_stop
execute at @e[type=minecraft:marker,tag=dpoc.anchor,limit=1] run tp @s ~ ~ ~
execute at @s anchored eyes run rotate @s facing entity @e[tag=dpoc.npc,limit=1] eyes
attribute @s minecraft:gravity modifier remove dpoc:freeze
effect clear @s minecraft:invisibility
data merge entity @e[type=minecraft:mannequin,tag=dpoc.npc,limit=1] {CustomNameVisible:1b}
kill @e[tag=dpoc.double]
kill @e[tag=dpoc.cam]
kill @e[tag=dpoc.probe]
tag @e remove dpoc.L
tag @e remove dpoc.S
kill @e[tag=dpoc.head]
