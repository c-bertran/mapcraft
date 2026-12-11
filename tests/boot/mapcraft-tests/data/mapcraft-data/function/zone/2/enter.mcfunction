execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"zone 2 \"z2\"","color":"aqua"},{"text":": ","color":"gray"},{"selector":"@s"},{"text":" enters","color":"gray"}]
execute store success score #first MC_Zone unless entity @e[tag=mc.z.2]
tag @s add mc.z.2
execute if score #first MC_Zone matches 1 run function #mapcraft-data:on/zone/2/occupied
function #mapcraft-data:on/zone/2/enter
