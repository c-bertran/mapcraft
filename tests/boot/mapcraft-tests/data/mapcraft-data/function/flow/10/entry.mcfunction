execute if score #on MC_Trace matches 1 if score #off10 MC_Flow matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 10 \"z2_ent_exit\"","color":"light_purple"},{"text":" skipped: flow disabled","color":"yellow"}]
execute if score #off10 MC_Flow matches 1 run return 0
execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 10 \"z2_ent_exit\"","color":"light_purple"},{"text":" runs on zone.entity_exit","color":"gray"},{"text":" for ","color":"gray"},{"selector":"@s"}]
function mapcraft-data:flow/10/n2
