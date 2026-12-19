title @s actionbar {"translate":"MC.undo.too_large","fallback":"Too large to undo","color":"red"}
function mapcraft-editor:built_in/undo/drop with storage mapcraft-editor:undo new
data modify storage mapcraft-editor:undo head set from storage mapcraft-editor:undo new
data modify storage mapcraft-editor:undo pay set from storage mapcraft-editor:undo head.p
function mapcraft-editor:built_in/undo/release
