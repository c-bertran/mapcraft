# Zone runtime without players: an armor stand stands in for the player (zone/1/test runs as @s, as the player tick does), generated stubs in mapcraft-data/function/zone
# Zone 1: two overlapping body boxes (x 200..204 and 202..207). Zone 2 tracks armor stands in x 220..224.
kill @e[tag=t_zs]
scoreboard players set #z1_enter MC_Calc 0
scoreboard players set #z1_exit MC_Calc 0
scoreboard players set #z2_ent_enter MC_Calc 0
scoreboard players set #z2_ent_exit MC_Calc 0
summon minecraft:armor_stand 210.5 70 201.5 {NoGravity:1b,Tags:["t_zs"]}
execute as @e[tag=t_zs] at @s run function mapcraft-data:zone/1/test
execute if score #z1_enter MC_Calc matches 0 if score #z1_exit MC_Calc matches 0 unless entity @e[tag=t_zs,tag=mc.z.1] run say PASS:zone_outside
execute unless score #z1_enter MC_Calc matches 0 run say FAIL:zone_outside
# Enter box A, then test again: one enter only
tp @e[tag=t_zs] 201.5 70 201.5
execute as @e[tag=t_zs] at @s run function mapcraft-data:zone/1/test
execute as @e[tag=t_zs] at @s run function mapcraft-data:zone/1/test
execute if score #z1_enter MC_Calc matches 1 if entity @e[tag=t_zs,tag=mc.z.1,tag=!mc.zn] run say PASS:zone_enter
execute unless score #z1_enter MC_Calc matches 1 run say FAIL:zone_enter
execute unless entity @e[tag=t_zs,tag=mc.z.1,tag=!mc.zn] run say FAIL:zone_enter
# Both boxes, then box B only: still inside, no exit and no second enter
tp @e[tag=t_zs] 203.5 70 201.5
execute as @e[tag=t_zs] at @s run function mapcraft-data:zone/1/test
tp @e[tag=t_zs] 205.5 70 201.5
execute as @e[tag=t_zs] at @s run function mapcraft-data:zone/1/test
execute if score #z1_enter MC_Calc matches 1 if score #z1_exit MC_Calc matches 0 if entity @e[tag=t_zs,tag=mc.z.1] run say PASS:zone_overlap
execute unless score #z1_enter MC_Calc matches 1 run say FAIL:zone_overlap
execute unless score #z1_exit MC_Calc matches 0 run say FAIL:zone_overlap
execute unless entity @e[tag=t_zs,tag=mc.z.1] run say FAIL:zone_overlap
# Out
tp @e[tag=t_zs] 210.5 70 201.5
execute as @e[tag=t_zs] at @s run function mapcraft-data:zone/1/test
execute if score #z1_exit MC_Calc matches 1 unless entity @e[tag=t_zs,tag=mc.z.1] run say PASS:zone_exit
execute unless score #z1_exit MC_Calc matches 1 run say FAIL:zone_exit
execute if entity @e[tag=t_zs,tag=mc.z.1] run say FAIL:zone_exit
# Back in: a second enter
tp @e[tag=t_zs] 201.5 70 201.5
execute as @e[tag=t_zs] at @s run function mapcraft-data:zone/1/test
execute if score #z1_enter MC_Calc matches 2 if entity @e[tag=t_zs,tag=mc.z.1] run say PASS:zone_reenter
execute unless score #z1_enter MC_Calc matches 2 run say FAIL:zone_reenter
# Entities: zone 2 tracks the stand when it enters the box (the tick calls zone/entities too, the tag keeps it to one enter)
tp @e[tag=t_zs] 221.5 70 221.5
function mapcraft-data:zone/entities
function mapcraft-data:zone/entities
execute if score #z2_ent_enter MC_Calc matches 1 if score #z2_ent_exit MC_Calc matches 0 if entity @e[tag=t_zs,tag=mc.ze.2] run say PASS:zone_entity_enter
execute unless score #z2_ent_enter MC_Calc matches 1 run say FAIL:zone_entity_enter
execute unless entity @e[tag=t_zs,tag=mc.ze.2] run say FAIL:zone_entity_enter
# Leaving the box exits the entity
tp @e[tag=t_zs] 230.5 70 221.5
function mapcraft-data:zone/entities
execute if score #z2_ent_exit MC_Calc matches 1 unless entity @e[tag=t_zs,tag=mc.ze.2] run say PASS:zone_entity_exit
execute unless score #z2_ent_exit MC_Calc matches 1 run say FAIL:zone_entity_exit
# Disabling fires the exit: the entity of zone 2, and the stand-in of zone 1 at its next test (a player would be exited by disable itself)
tp @e[tag=t_zs] 221.5 70 221.5
function mapcraft-data:zone/entities
function mapcraft-data:zone/2/disable
function mapcraft-data:zone/1/disable
execute as @e[tag=t_zs] at @s run function mapcraft-data:zone/1/test
function mapcraft-data:zone/entities
execute if score #z2_ent_exit MC_Calc matches 2 if score #z2_ent_enter MC_Calc matches 2 if score #z1_exit MC_Calc matches 2 unless entity @e[tag=t_zs,tag=mc.ze.2] unless entity @e[tag=t_zs,tag=mc.z.1] run say PASS:zone_disable_exits
execute unless score #z2_ent_exit MC_Calc matches 2 run say FAIL:zone_disable_exits
execute unless score #z2_ent_enter MC_Calc matches 2 run say FAIL:zone_disable_exits
execute unless score #z1_exit MC_Calc matches 2 run say FAIL:zone_disable_exits
function mapcraft-data:zone/2/enable
function mapcraft-data:zone/1/enable
kill @e[tag=t_zs]
