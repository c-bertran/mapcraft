# Public: stops every sound for the executing player, empties both channels and the voice line.
scoreboard players set @s MC_SoundMusic 0
scoreboard players set @s MC_SoundMusicNext 0
scoreboard players set @s MC_SoundAmb 0
execute if score @s MC_SoundSayTime matches 1.. run function mapcraft:built_in/sound/say/clear
stopsound @s
