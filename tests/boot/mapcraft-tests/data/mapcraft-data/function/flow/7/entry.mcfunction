execute if score #on MC_Trace matches 1 if score #off7 MC_Flow matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 7 \"z1_enter\"","color":"light_purple"},{"text":" skipped: flow disabled","color":"yellow"}]
execute if score #off7 MC_Flow matches 1 run return 0
execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 7 \"z1_enter\"","color":"light_purple"},{"text":" runs on zone.enter","color":"gray"},{"text":" for ","color":"gray"},{"selector":"@s"}]
function mapcraft-data:flow/7/n2
