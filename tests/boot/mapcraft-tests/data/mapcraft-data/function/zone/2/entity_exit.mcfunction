execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"zone 2 \"z2\"","color":"aqua"},{"text":": entity ","color":"gray"},{"selector":"@s"},{"text":" leaves","color":"gray"}]
tag @s remove mc.ze.2
tag @s remove mc.zn
function #mapcraft-data:on/zone/2/entity_exit
