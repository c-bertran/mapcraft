execute if score #on MC_Trace matches 1 if score #off5 MC_Flow matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 5 \"changed\"","color":"light_purple"},{"text":" skipped: flow disabled","color":"yellow"}]
execute if score #off5 MC_Flow matches 1 run return 0
execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 5 \"changed\"","color":"light_purple"},{"text":" runs on flag.changed","color":"gray"}]
function mapcraft-data:flow/5/n2
