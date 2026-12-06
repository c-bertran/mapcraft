scoreboard players add @s MC_SoundAmbTime 1
execute if score @s MC_SoundAmbTime >= @s MC_SoundAmbEnd run function mapcraft:built_in/sound/ambience/step
