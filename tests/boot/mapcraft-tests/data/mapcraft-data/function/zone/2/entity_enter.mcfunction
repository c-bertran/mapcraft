execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"zone 2 \"z2\"","color":"aqua"},{"text":": entity ","color":"gray"},{"selector":"@s"},{"text":" enters","color":"gray"}]
tag @s add mc.ze.2
function #mapcraft-data:on/zone/2/entity_enter
