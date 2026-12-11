execute if score #on MC_Trace matches 1 if score #off15 MC_Flow matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 15 \"fl_adv_done\"","color":"light_purple"},{"text":" skipped: flow disabled","color":"yellow"}]
execute if score #off15 MC_Flow matches 1 run return 0
execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 15 \"fl_adv_done\"","color":"light_purple"},{"text":" runs on advancement.done","color":"gray"},{"text":" for ","color":"gray"},{"selector":"@s"}]
function mapcraft-data:flow/15/n2
