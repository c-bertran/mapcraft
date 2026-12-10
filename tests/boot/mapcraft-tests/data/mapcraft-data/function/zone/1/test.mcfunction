execute if score #off1 MC_Zone matches 1 run return run execute if entity @s[tag=mc.z.1] run function mapcraft-data:zone/1/exit
execute if entity @s[x=200,y=70,z=200,dx=3,dy=2,dz=2] run tag @s add mc.zn
execute if entity @s[x=202,y=70,z=200,dx=4,dy=2,dz=2] run tag @s add mc.zn
execute if entity @s[tag=mc.zn,tag=!mc.z.1] run function mapcraft-data:zone/1/enter
execute if entity @s[tag=!mc.zn,tag=mc.z.1] run function mapcraft-data:zone/1/exit
execute if entity @s[tag=mc.zn,tag=mc.z.1] run function #mapcraft-data:on/zone/1/inside
tag @s remove mc.zn
