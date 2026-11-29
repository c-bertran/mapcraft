$kill @e[tag=mapcraft.shape.$(id)]
function mapcraft_editor:built_in/box/shape/edges with storage mapcraft_editor:box shape
execute if score #s MC_Calc matches 0..1 run function mapcraft_editor:built_in/box/shape/sides with storage mapcraft_editor:box shape
execute if score #s MC_Calc matches 0 run function mapcraft_editor:built_in/box/shape/caps with storage mapcraft_editor:box shape
