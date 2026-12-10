execute if score #off2 MC_Zone matches 1 run return 0
tag @e[tag=mc.ze.2] add mc.zn
execute positioned 220 70 220 as @e[dx=3,dy=2,dz=2,tag=mc.ze.2] run tag @s remove mc.zn
execute as @e[tag=mc.zn] at @s run function mapcraft-data:zone/2/entity_exit
execute positioned 220 70 220 as @e[dx=3,dy=2,dz=2,type=minecraft:armor_stand,tag=!mc.ze.2] at @s run function mapcraft-data:zone/2/entity_enter
