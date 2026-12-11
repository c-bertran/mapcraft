execute if score #on MC_Trace matches 1 if score #off14 MC_Flow matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 14 \"fl_cut_event\"","color":"light_purple"},{"text":" skipped: flow disabled","color":"yellow"}]
execute if score #off14 MC_Flow matches 1 run return 0
execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 14 \"fl_cut_event\"","color":"light_purple"},{"text":" runs on cutscene.event","color":"gray"},{"text":" for ","color":"gray"},{"selector":"@s"}]
function mapcraft-data:flow/14/n2
