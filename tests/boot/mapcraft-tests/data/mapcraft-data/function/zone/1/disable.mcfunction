execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"zone 1 \"z1\"","color":"aqua"},{"text":" disabled","color":"gray"}]
scoreboard players set #off1 MC_Zone 1
execute as @a[tag=mc.z.1] at @s run function mapcraft-data:zone/1/exit
