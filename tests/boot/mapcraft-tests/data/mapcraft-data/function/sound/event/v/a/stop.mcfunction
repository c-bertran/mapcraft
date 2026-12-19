stopsound @s * mapcraft:v/a
execute if score @s MC_SoundSayTime matches 1.. if score @s MC_SoundSayId matches 7 run function mapcraft:built_in/sound/say/clear
