# Public: plays the music saved by sound/music/push again, from its first track (stops if none).
execute unless score @s MC_SoundMusicSaved matches 1.. run return run function mapcraft:sound/music/stop
execute store result storage mapcraft:sound fn.id int 1 run scoreboard players get @s MC_SoundMusicSaved
scoreboard players set @s MC_SoundMusicSaved 0
function mapcraft:sound/music/play with storage mapcraft:sound fn
