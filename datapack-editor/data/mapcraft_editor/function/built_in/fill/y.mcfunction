execute positioned ~ ~ ~ run function mapcraft_editor:built_in/fill/summon/z
scoreboard players remove @s MC_Fill 1
execute as @e[tag=Fill,tag=Point,tag=Z,sort=nearest] at @s run function mapcraft_editor:built_in/fill/z
execute if score @s MC_Fill matches ..0 run kill @s
execute if score @s MC_Fill matches 1.. positioned ^ ^ ^1 run function mapcraft_editor:built_in/fill/y
