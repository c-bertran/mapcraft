# Macro {id}, run as the player: queue the restore of the player record (one level: the record is gone afterwards)
$execute unless data storage mapcraft-editor:undo rec."$(id)" run return run title @s actionbar {"translate":"MC.undo.none","fallback":"Nothing to undo","color":"red"}
$data modify storage mapcraft-editor:undo head set from storage mapcraft-editor:undo rec."$(id)"
$data remove storage mapcraft-editor:undo rec."$(id)"
data modify storage mapcraft-editor:undo head merge value {k:"back",wait:2}
data modify storage mapcraft-editor:undo queue append from storage mapcraft-editor:undo head
function mapcraft-editor:built_in/undo/load with storage mapcraft-editor:undo head
title @s actionbar {"translate":"MC.undo.done","fallback":"Undone","color":"green"}
