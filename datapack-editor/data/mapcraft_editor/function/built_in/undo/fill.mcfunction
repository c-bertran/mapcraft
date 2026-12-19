# Run as the player (from fill/main) with the job in storage mapcraft-editor:job new: back up the selection, then start the job
data modify storage mapcraft-editor:undo new set value {k:"job"}
data modify storage mapcraft-editor:undo new.dim set from entity @s Dimension
data modify storage mapcraft-editor:undo new.id set from storage mapcraft-editor:job new.id
execute store result storage mapcraft-editor:undo new.slot int 1 run scoreboard players get @s MC_EditorSlot
data modify storage mapcraft-editor:undo new.x1 set from storage mapcraft-editor:job new.x1
data modify storage mapcraft-editor:undo new.y1 set from storage mapcraft-editor:job new.y1
data modify storage mapcraft-editor:undo new.z1 set from storage mapcraft-editor:job new.z1
data modify storage mapcraft-editor:undo new.x2 set from storage mapcraft-editor:job new.x2
data modify storage mapcraft-editor:undo new.y2 set from storage mapcraft-editor:job new.y2
data modify storage mapcraft-editor:undo new.z2 set from storage mapcraft-editor:job new.z2
data modify storage mapcraft-editor:undo new.p set from storage mapcraft-editor:job new
function mapcraft-editor:built_in/undo/begin
