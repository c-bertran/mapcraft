title @s actionbar {"translate":"MC.undo.too_large","fallback":"Too large to undo","color":"red"}
function mapcraft_editor:built_in/undo/drop with storage mapcraft_editor:undo new
data modify storage mapcraft_editor:undo head set from storage mapcraft_editor:undo new
data modify storage mapcraft_editor:undo pay set from storage mapcraft_editor:undo head.p
function mapcraft_editor:built_in/undo/release
