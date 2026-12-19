# Runs as a player whose voice timer runs. The action bar fades about 20 ticks before its 60 ticks end, so the line is shown again every 30 ticks.
scoreboard players remove @s MC_SoundSayTime 1
scoreboard players remove @s MC_SoundSayNext 1
execute if score @s MC_SoundSayTime matches ..0 run return run function mapcraft:built_in/sound/say/clear
execute unless score @s MC_SoundSayNext matches ..0 run return 0
scoreboard players set @s MC_SoundSayNext 30
execute store result storage mapcraft:sound fn.id int 1 run scoreboard players get @s MC_SoundSayId
function mapcraft:built_in/sound/say/call with storage mapcraft:sound fn
