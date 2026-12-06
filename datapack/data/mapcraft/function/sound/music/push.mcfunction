# Public: remembers the current music, then plays <id> now (a boss fight). sound/music/pop goes back.
scoreboard players operation @s MC_SoundMusicSaved = @s MC_SoundMusic
$function mapcraft:sound/music/play {id:$(id)}
