# Rebuild only when the zone or the shape changed, or the entity count is off (12 edges, +8 side crosses for Wall, +4 top/bottom crosses for Curb)
$execute store success score #ch MC_Calc run data modify storage mapcraft_editor:box last.shape$(id) set from storage mapcraft_editor:box shape
$execute store result score #n MC_Calc if entity @e[tag=mapcraft.shape.$(id)]
scoreboard players set #e MC_Calc 24
execute if score #s MC_Calc matches 1 run scoreboard players set #e MC_Calc 20
execute if score #s MC_Calc matches 2 run scoreboard players set #e MC_Calc 12
execute unless score #n MC_Calc = #e MC_Calc run scoreboard players set #ch MC_Calc 1
execute if score #ch MC_Calc matches 1 run function mapcraft_editor:built_in/box/shape/build with storage mapcraft_editor:box shape
