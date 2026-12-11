execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"zone 1 \"z1\"","color":"aqua"},{"text":": ","color":"gray"},{"selector":"@s"},{"text":" leaves","color":"gray"}]
tag @s remove mc.z.1
function #mapcraft-data:on/zone/1/exit
execute unless entity @e[tag=mc.z.1] run function #mapcraft-data:on/zone/1/empty
