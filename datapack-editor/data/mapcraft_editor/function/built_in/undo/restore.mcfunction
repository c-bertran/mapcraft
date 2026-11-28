# Macro {id}, run as the player: queue the restore of the player record (one level: the record is gone afterwards)
$execute unless data storage mapcraft_editor:undo rec."$(id)" run return run title @s actionbar {"translate":"MC.undo.none","fallback":"Nothing to undo","color":"red"}
$data modify storage mapcraft_editor:undo head set from storage mapcraft_editor:undo rec."$(id)"
$data remove storage mapcraft_editor:undo rec."$(id)"
data modify storage mapcraft_editor:undo head merge value {k:"back",wait:2}
data modify storage mapcraft_editor:undo queue append from storage mapcraft_editor:undo head
function mapcraft_editor:built_in/undo/load with storage mapcraft_editor:undo head
title @s actionbar {"translate":"MC.undo.done","fallback":"Undone","color":"green"}
