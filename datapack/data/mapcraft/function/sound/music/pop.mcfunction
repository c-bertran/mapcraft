# Public: plays the music saved by sound/music/push again, on the track that was playing (stops if none).
# Minecraft cannot seek: that track restarts from its beginning, and a list goes on with the next one.
execute unless score @s MC_SoundMusicSaved matches 1.. run return run function mapcraft:sound/music/stop
stopsound @s music
stopsound @s record
scoreboard players operation @s MC_SoundMusic = @s MC_SoundMusicSaved
scoreboard players set @s MC_SoundMusicSaved 0
scoreboard players set @s MC_SoundMusicNext 0
scoreboard players set @s MC_SoundMusicEnd 2147483647
scoreboard players set @s MC_SoundMusicTime 0
execute store result storage mapcraft:sound fn.id int 1 run scoreboard players get @s MC_SoundMusic
execute store result storage mapcraft:sound fn.track int 1 run scoreboard players get @s MC_SoundMusicTrackSaved
function mapcraft:built_in/sound/music/track with storage mapcraft:sound fn
