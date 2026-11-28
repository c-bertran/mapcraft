execute store result score #uw MC_Calc run data get storage mapcraft_editor:undo head.wait
execute if score #uw MC_Calc matches 1.. run return run function mapcraft_editor:built_in/undo/wait
data modify storage mapcraft_editor:undo pay set from storage mapcraft_editor:undo head.p
data remove storage mapcraft_editor:undo head.p
execute if data storage mapcraft_editor:undo head{k:"back"} run return run function mapcraft_editor:built_in/undo/back with storage mapcraft_editor:undo head
function mapcraft_editor:built_in/undo/save with storage mapcraft_editor:undo head
function mapcraft_editor:built_in/undo/unload with storage mapcraft_editor:undo head
function mapcraft_editor:built_in/undo/release
