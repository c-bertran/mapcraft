scoreboard players set #area MC_Sound 0
execute if entity @s[x=12,y=-60,z=2,dx=2,dy=2,dz=2] run scoreboard players set #area MC_Sound 1
execute unless score @s MC_SoundArea = #area MC_Sound run function mapcraft:built_in/sound/area/enter
