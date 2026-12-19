# Public: plays the music saved by sound/music/push again, on the track that was playing, from its beginning: no seek (stops if none).
execute unless score @s MC_SoundMusicSaved matches 1.. run return run function mapcraft:sound/music/stop
function mapcraft:sound/music/stop
scoreboard players operation @s MC_SoundMusic = @s MC_SoundMusicSaved
execute store result storage mapcraft:sound fn.id int 1 run scoreboard players get @s MC_SoundMusicSaved
execute store result storage mapcraft:sound fn.track int 1 run scoreboard players get @s MC_SoundMusicTrackSaved
scoreboard players set @s MC_SoundMusicSaved 0
function mapcraft:built_in/sound/music/track with storage mapcraft:sound fn
