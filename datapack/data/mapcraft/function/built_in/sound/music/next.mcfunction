# End of a track: the queued music if any (-1 = stop), else the next track of the current one.
execute if score @s MC_SoundMusicNext matches -1 run return run function mapcraft:sound/music/stop
execute if score @s MC_SoundMusicNext matches 1.. run scoreboard players set @s MC_SoundMusicStep 0
execute if score @s MC_SoundMusicNext matches 1.. run scoreboard players operation @s MC_SoundMusic = @s MC_SoundMusicNext
scoreboard players set @s MC_SoundMusicNext 0
execute if score @s MC_SoundMusic matches 1.. run function mapcraft:built_in/sound/music/step
