# (Re)starts MC_SoundAmb (generated: mapcraft-data:sound/ambience/<id>). A missing id never ends.
scoreboard players set @s MC_SoundAmbEnd 2147483647
execute store result storage mapcraft:sound fn.id int 1 run scoreboard players get @s MC_SoundAmb
function mapcraft:built_in/sound/ambience/call with storage mapcraft:sound fn
