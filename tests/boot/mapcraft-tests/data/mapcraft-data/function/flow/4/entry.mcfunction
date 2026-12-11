execute if score #on MC_Trace matches 1 if score #off4 MC_Flow matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 4 \"wait\"","color":"light_purple"},{"text":" skipped: flow disabled","color":"yellow"}]
execute if score #off4 MC_Flow matches 1 run return 0
execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 4 \"wait\"","color":"light_purple"},{"text":" runs on flow.called","color":"gray"},{"text":" for ","color":"gray"},{"selector":"@s"}]
function mapcraft-data:flow/4/n2
