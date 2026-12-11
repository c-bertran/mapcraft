execute if score #on MC_Trace matches 1 if score #off12 MC_Flow matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 12 \"z1_empty\"","color":"light_purple"},{"text":" skipped: flow disabled","color":"yellow"}]
execute if score #off12 MC_Flow matches 1 run return 0
execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 12 \"z1_empty\"","color":"light_purple"},{"text":" runs on zone.empty","color":"gray"},{"text":" for ","color":"gray"},{"selector":"@s"}]
function mapcraft-data:flow/12/n2
