execute if score #on MC_Trace matches 1 if score #off2 MC_Flow matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 2 \"once\"","color":"light_purple"},{"text":" skipped: flow disabled","color":"yellow"}]
execute if score #off2 MC_Flow matches 1 run return 0
execute if score #on MC_Trace matches 1 if entity @s[tag=mc.f.2] run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 2 \"once\"","color":"light_purple"},{"text":" skipped: already ran for this player (once per player)","color":"yellow"}]
execute if entity @s[tag=mc.f.2] run return 0
tag @s add mc.f.2
execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 2 \"once\"","color":"light_purple"},{"text":" runs on flow.called","color":"gray"},{"text":" for ","color":"gray"},{"selector":"@s"}]
function mapcraft-data:flow/2/n2
