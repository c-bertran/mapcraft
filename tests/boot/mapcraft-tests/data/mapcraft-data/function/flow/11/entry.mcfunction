execute if score #on MC_Trace matches 1 if score #off11 MC_Flow matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 11 \"z1_occupied\"","color":"light_purple"},{"text":" skipped: flow disabled","color":"yellow"}]
execute if score #off11 MC_Flow matches 1 run return 0
execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 11 \"z1_occupied\"","color":"light_purple"},{"text":" runs on zone.occupied","color":"gray"},{"text":" for ","color":"gray"},{"selector":"@s"}]
function mapcraft-data:flow/11/n2
