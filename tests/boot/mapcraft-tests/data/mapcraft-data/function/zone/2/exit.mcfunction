execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"zone 2 \"z2\"","color":"aqua"},{"text":": ","color":"gray"},{"selector":"@s"},{"text":" leaves","color":"gray"}]
tag @s remove mc.z.2
function #mapcraft-data:on/zone/2/exit
execute unless entity @e[tag=mc.z.2] run function #mapcraft-data:on/zone/2/empty
