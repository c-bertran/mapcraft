execute if score #on MC_Trace matches 1 if score #off9 MC_Flow matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 9 \"z2_ent_enter\"","color":"light_purple"},{"text":" skipped: flow disabled","color":"yellow"}]
execute if score #off9 MC_Flow matches 1 run return 0
execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 9 \"z2_ent_enter\"","color":"light_purple"},{"text":" runs on zone.entity_enter","color":"gray"},{"text":" for ","color":"gray"},{"selector":"@s"}]
function mapcraft-data:flow/9/n2
