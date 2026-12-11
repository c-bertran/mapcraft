execute if score #on MC_Trace matches 1 if score #off1 MC_Flow matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 1 \"branch\"","color":"light_purple"},{"text":" skipped: flow disabled","color":"yellow"}]
execute if score #off1 MC_Flow matches 1 run return 0
execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 1 \"branch\"","color":"light_purple"},{"text":" runs on flow.called","color":"gray"},{"text":" for ","color":"gray"},{"selector":"@s"}]
function mapcraft-data:flow/1/n2
