scoreboard players set #idle dpoc_v 0
tag @s add dpoc.talking
execute store result score #n dpoc_v run data get storage dpoc:d choices
scoreboard players set #sel dpoc_v 0
execute store result score #last dpoc_v run data get entity @s SelectedItemSlot
execute if score #mode dpoc_v matches 2..3 unless entity @e[type=minecraft:text_display,tag=dpoc.bubble] at @e[tag=dpoc.npc,limit=1] run summon minecraft:text_display ~ ~2.35 ~ {Tags:["dpoc","dpoc.bubble"],billboard:"center",line_width:180,background:-1342177280,alignment:"center"}
execute if score #mode dpoc_v matches 1 run function dpoc:b/say with storage dpoc:d
execute if score #mode dpoc_v matches 2 run data modify entity @e[type=minecraft:text_display,tag=dpoc.bubble,limit=1] text set from storage dpoc:d text
execute if score #mode dpoc_v matches 1..2 run function dpoc:b/choices
execute if score #mode dpoc_v matches 3 run function dpoc:w/render
execute if score #mode dpoc_v matches 4 at @s run function dpoc:h/start
execute if score #mode dpoc_v matches 4 run function dpoc:h/render
execute if score #mode dpoc_v matches 5..6 if entity @s[tag=dpoc.cine] run function dpoc:cine/npc_shot
execute if score #mode dpoc_v matches 5..6 at @s run function dpoc:cine/start
execute if score #mode dpoc_v matches 5..6 run function dpoc:h/render
