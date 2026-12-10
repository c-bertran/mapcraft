scoreboard players set #area MC_Sound 0
execute if entity @s[tag=mc.z.1] run scoreboard players set #area MC_Sound 1
execute unless score @s MC_SoundArea = #area MC_Sound run function mapcraft:built_in/sound/area/enter
