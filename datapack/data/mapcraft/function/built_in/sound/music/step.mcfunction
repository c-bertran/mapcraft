# Starts the next track of MC_SoundMusic (generated: mapcraft-data:sound/music/<id>). A missing id never ends.
scoreboard players set @s MC_SoundMusicEnd 2147483647
scoreboard players set @s MC_SoundMusicTime 0
execute store result storage mapcraft:sound fn.id int 1 run scoreboard players get @s MC_SoundMusic
function mapcraft:built_in/sound/music/call with storage mapcraft:sound fn
