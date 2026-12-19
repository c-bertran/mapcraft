# Public: remembers the current music and its track, then plays <id> now (a boss fight). sound/music/pop goes back.
scoreboard players operation @s MC_SoundMusicSaved = @s MC_SoundMusic
scoreboard players operation @s MC_SoundMusicTrackSaved = @s MC_SoundMusicTrack
$function mapcraft:sound/music/play {id:$(id)}
