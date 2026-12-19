scoreboard players remove @s MC_SoundSayTime 1
execute if score @s MC_SoundSayTime matches ..0 run return run function mapcraft:built_in/sound/say/clear
execute if score @s MC_SoundSayNext matches 2.. run return run scoreboard players remove @s MC_SoundSayNext 1
scoreboard players set @s MC_SoundSayNext 30
execute store result storage mapcraft:sound fn.id int 1 run scoreboard players get @s MC_SoundSayId
function mapcraft:built_in/sound/say/call with storage mapcraft:sound fn
