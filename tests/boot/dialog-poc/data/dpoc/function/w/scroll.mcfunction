scoreboard players set #idle dpoc_v 0
scoreboard players operation #d dpoc_v = #slot dpoc_v
scoreboard players operation #d dpoc_v -= #last dpoc_v
# 8 -> 0 is one step forward, 0 -> 8 one step back
execute if score #d dpoc_v matches 5.. run scoreboard players remove #d dpoc_v 9
execute if score #d dpoc_v matches ..-5 run scoreboard players add #d dpoc_v 9
execute if score #d dpoc_v matches 1.. run scoreboard players add #sel dpoc_v 1
execute if score #d dpoc_v matches ..-1 run scoreboard players remove #sel dpoc_v 1
scoreboard players operation #sel dpoc_v += #n dpoc_v
scoreboard players operation #sel dpoc_v %= #n dpoc_v
scoreboard players operation #last dpoc_v = #slot dpoc_v
playsound minecraft:ui.button.click master @s ~ ~ ~ 0.3 1.6
execute if score #mode dpoc_v matches 3 run function dpoc:w/render
execute if score #mode dpoc_v matches 4 run function dpoc:h/render
