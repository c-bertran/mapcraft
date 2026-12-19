# Rebuild only when the box changed or is not exactly 13 entities
$execute store success score #ch MC_Calc run data modify storage mapcraft-editor:box last.$(k)$(id) set from storage mapcraft-editor:box cur
$execute store result score #n MC_Calc if entity @e[tag=mapcraft.$(k).$(id)]
execute unless score #n MC_Calc matches 13 run scoreboard players set #ch MC_Calc 1
execute if score #ch MC_Calc matches 1 run function mapcraft-editor:built_in/box/build with storage mapcraft-editor:box cur
