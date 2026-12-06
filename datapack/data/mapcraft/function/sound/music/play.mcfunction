# Public: plays music or music list <id> now, from its first track.
#	function mapcraft:sound/music/play {id:3}
stopsound @s music
stopsound @s record
$scoreboard players set @s MC_SoundMusic $(id)
scoreboard players set @s MC_SoundMusicStep 0
scoreboard players set @s MC_SoundMusicNext 0
function mapcraft:built_in/sound/music/step
