execute if score #on MC_Trace matches 1 if score #off8 MC_Flow matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 8 \"z1_exit\"","color":"light_purple"},{"text":" skipped: flow disabled","color":"yellow"}]
execute if score #off8 MC_Flow matches 1 run return 0
execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 8 \"z1_exit\"","color":"light_purple"},{"text":" runs on zone.exit","color":"gray"},{"text":" for ","color":"gray"},{"selector":"@s"}]
function mapcraft-data:flow/8/n2
