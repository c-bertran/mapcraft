# Macro (record): clone the buffer back to where it came from, give the buffer chunks back
$clone from mapcraft-editor:buffer $(X0) $(y1) 1024 $(X1) $(y2) $(Z1) to $(dim) $(x1) $(y1) $(z1)
function mapcraft-editor:built_in/undo/unload with storage mapcraft-editor:undo head
