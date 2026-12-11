execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"zone 1 \"z1\"","color":"aqua"},{"text":": ","color":"gray"},{"selector":"@s"},{"text":" enters","color":"gray"}]
execute store success score #first MC_Zone unless entity @e[tag=mc.z.1]
tag @s add mc.z.1
execute if score #first MC_Zone matches 1 run function #mapcraft-data:on/zone/1/occupied
function #mapcraft-data:on/zone/1/enter
