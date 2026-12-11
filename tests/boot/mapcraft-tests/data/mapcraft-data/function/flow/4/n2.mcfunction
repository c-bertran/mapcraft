execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 4 \"wait\"","color":"light_purple"},{"text":" › n2 waits 10 ticks","color":"gray"}]
execute store result score @s mc.w.4.2 run time query gametime
scoreboard players add @s mc.w.4.2 10
tag @s add mc.w.4.2
schedule function mapcraft-data:flow/4/n2_resume 10t append
