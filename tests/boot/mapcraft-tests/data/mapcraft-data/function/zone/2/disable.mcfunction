execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"zone 2 \"z2\"","color":"aqua"},{"text":" disabled","color":"gray"}]
scoreboard players set #off2 MC_Zone 1
execute as @a[tag=mc.z.2] at @s run function mapcraft-data:zone/2/exit
execute as @e[tag=mc.ze.2] at @s run function mapcraft-data:zone/2/entity_exit
