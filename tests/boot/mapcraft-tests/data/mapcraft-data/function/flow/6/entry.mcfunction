execute if score #on MC_Trace matches 1 if score #off6 MC_Flow matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 6 \"load\"","color":"light_purple"},{"text":" skipped: flow disabled","color":"yellow"}]
execute if score #off6 MC_Flow matches 1 run return 0
execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 6 \"load\"","color":"light_purple"},{"text":" runs on map.load","color":"gray"}]
function mapcraft-data:flow/6/n2
