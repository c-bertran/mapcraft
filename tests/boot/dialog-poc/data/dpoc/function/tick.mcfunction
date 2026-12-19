execute as @e[type=minecraft:mannequin,tag=dpoc.npc] at @s anchored eyes if entity @e[tag=dpoc.double] run rotate @s facing entity @e[tag=dpoc.double,limit=1] eyes
execute as @e[type=minecraft:mannequin,tag=dpoc.npc] at @s anchored eyes unless entity @e[tag=dpoc.double] if entity @p[distance=..6] run rotate @s facing entity @p eyes
execute as @e[type=minecraft:mannequin,tag=dpoc.double] at @s anchored eyes run rotate @s facing entity @e[tag=dpoc.npc,limit=1] eyes
execute as @e[type=minecraft:mannequin,tag=dpoc.npc,limit=1] at @s run tp @e[type=minecraft:interaction,tag=dpoc.click] ~ ~ ~
execute as @e[type=minecraft:mannequin,tag=dpoc.npc,limit=1] at @s run tp @e[type=minecraft:text_display,tag=dpoc.bubble] ~ ~2.35 ~
scoreboard players enable @a dpoc
execute as @a[scores={dpoc=1..}] run function dpoc:trig
# walking away ends the talk
execute as @a[tag=dpoc.talking,tag=!dpoc.locked] at @s unless entity @e[tag=dpoc.npc,distance=..8] run function dpoc:line/0
execute as @a[tag=dpoc.talking] if score #mode dpoc_v matches 3 run function dpoc:w/tick
execute as @a[tag=dpoc.talking] if score #mode dpoc_v matches 4 run function dpoc:h/tick
execute as @a[tag=dpoc.talking] if score #mode dpoc_v matches 5..6 run function dpoc:cine/tick
