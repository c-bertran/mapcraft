# Public: skips to the next track of the current music list.
execute unless score @s MC_SoundMusic matches 1.. run return fail
stopsound @s music
stopsound @s record
function mapcraft:built_in/sound/music/step
