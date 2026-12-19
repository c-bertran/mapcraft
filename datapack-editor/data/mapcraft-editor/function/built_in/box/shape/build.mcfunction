$kill @e[tag=mapcraft.shape.$(id)]
function mapcraft-editor:built_in/box/shape/edges with storage mapcraft-editor:box shape
execute if score #s MC_Calc matches 0..1 run function mapcraft-editor:built_in/box/shape/sides with storage mapcraft-editor:box shape
execute if score #s MC_Calc matches 0 run function mapcraft-editor:built_in/box/shape/caps with storage mapcraft-editor:box shape
