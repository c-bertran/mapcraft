$kill @e[tag=mapcraft.sel.$(id)]
$kill @e[tag=mapcraft.copy.$(id)]
$data remove storage mapcraft-editor:box last.sel$(id)
$data remove storage mapcraft-editor:box last.copy$(id)
$kill @e[tag=mapcraft.shape.$(id)]
$data remove storage mapcraft-editor:box last.shape$(id)
