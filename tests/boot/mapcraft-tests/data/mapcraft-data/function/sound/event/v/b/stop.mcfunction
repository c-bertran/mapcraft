stopsound @s * mapcraft:v/b
execute if score @s MC_SoundSayTime matches 1.. if score @s MC_SoundSayId matches 8 run function mapcraft:built_in/sound/say/clear
