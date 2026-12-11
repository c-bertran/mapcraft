# Zone 1 occupied / empty (flows 11 and 12 count them): the first one in fires occupied, the last one out fires empty; armor stands stand in for players
kill @e[tag=t_zo]
scoreboard players set #z1_occupied MC_Calc 0
scoreboard players set #z1_empty MC_Calc 0
summon minecraft:armor_stand 201.5 70 201.5 {NoGravity:1b,Tags:["t_zo","t_zo_a"]}
summon minecraft:armor_stand 210.5 70 201.5 {NoGravity:1b,Tags:["t_zo","t_zo_b"]}
execute as @e[tag=t_zo] at @s run function mapcraft-data:zone/1/test
execute if score #z1_occupied MC_Calc matches 1 if score #z1_empty MC_Calc matches 0 run say PASS:zone_occupied
execute unless score #z1_occupied MC_Calc matches 1 run say FAIL:zone_occupied
execute unless score #z1_empty MC_Calc matches 0 run say FAIL:zone_occupied
# A second one comes in: no new occupied
tp @e[tag=t_zo_b] 203.5 70 201.5
execute as @e[tag=t_zo] at @s run function mapcraft-data:zone/1/test
execute if score #z1_occupied MC_Calc matches 1 run say PASS:zone_occupied_once
execute unless score #z1_occupied MC_Calc matches 1 run say FAIL:zone_occupied_once
# The first one leaves: someone is still inside, no empty
tp @e[tag=t_zo_a] 210.5 70 201.5
execute as @e[tag=t_zo] at @s run function mapcraft-data:zone/1/test
execute if score #z1_empty MC_Calc matches 0 run say PASS:zone_not_empty
execute unless score #z1_empty MC_Calc matches 0 run say FAIL:zone_not_empty
# The last one leaves: empty
tp @e[tag=t_zo_b] 210.5 70 201.5
execute as @e[tag=t_zo] at @s run function mapcraft-data:zone/1/test
execute if score #z1_empty MC_Calc matches 1 if score #z1_occupied MC_Calc matches 1 run say PASS:zone_empty
execute unless score #z1_empty MC_Calc matches 1 run say FAIL:zone_empty
execute unless score #z1_occupied MC_Calc matches 1 run say FAIL:zone_empty
kill @e[tag=t_zo]
