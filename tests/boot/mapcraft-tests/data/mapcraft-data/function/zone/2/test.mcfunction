execute if score #off2 MC_Zone matches 1 run return run execute if entity @s[tag=mc.z.2] run function mapcraft-data:zone/2/exit
execute if entity @s[x=220,y=70,z=220,dx=3,dy=2,dz=2] run tag @s add mc.zn
execute if entity @s[tag=mc.zn,tag=!mc.z.2] run function mapcraft-data:zone/2/enter
execute if entity @s[tag=!mc.zn,tag=mc.z.2] run function mapcraft-data:zone/2/exit
execute if entity @s[tag=mc.zn,tag=mc.z.2] run function #mapcraft-data:on/zone/2/inside
tag @s remove mc.zn
