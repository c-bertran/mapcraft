# Runs as each player, every tick: the music and ambience channels, then the areas every 10 ticks.
execute unless score @s MC_SoundMusic = @s MC_SoundMusic run function mapcraft:built_in/sound/join
execute if score @s MC_SoundMusic matches 1.. run function mapcraft:built_in/sound/music/tick
execute if score @s MC_SoundAmb matches 1.. run function mapcraft:built_in/sound/ambience/tick
execute if score @s MC_SoundSayTime matches 1.. run function mapcraft:built_in/sound/say/tick
execute if score #t MC_Sound matches 0 unless score @s MC_SoundAreasOff matches 1 run function mapcraft:built_in/sound/call {fn:"areas"}
