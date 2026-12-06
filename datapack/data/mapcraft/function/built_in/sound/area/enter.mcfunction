# The player is now in area #area (0 = none): play what that area plays.
scoreboard players operation @s MC_SoundArea = #area MC_Sound
execute store result storage mapcraft:sound fn.id int 1 run scoreboard players get #area MC_Sound
function mapcraft:built_in/sound/area/call with storage mapcraft:sound fn
