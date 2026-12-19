execute if score @s dpoc matches 101..106 run scoreboard players operation #mode dpoc_v = @s dpoc
execute if score @s dpoc matches 101..106 run scoreboard players remove #mode dpoc_v 100
execute if score @s dpoc matches 101..106 run tellraw @s {text:"mode changé",color:"gray"}
execute if score @s dpoc matches 101..106 run return run scoreboard players set @s dpoc 0
execute store result storage dpoc:t go.n int 1 run scoreboard players remove @s dpoc 1
scoreboard players set @s dpoc 0
# a choice clicked in an old chat line after the talk ended is ignored
execute if entity @s[tag=dpoc.talking] run function dpoc:goto with storage dpoc:t go
