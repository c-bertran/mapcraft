# Public: plays looping ambience <id> now on the ambience channel.
stopsound @s ambient
$scoreboard players set @s MC_SoundAmb $(id)
scoreboard players set @s MC_SoundAmbTime 0
function mapcraft:built_in/sound/ambience/step
