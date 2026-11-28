# Undo the last fill, paste or brush dab of the player (one level). Run as the player.
execute store result storage mapcraft_editor:undo arg.id int 1 run scoreboard players get @s MC_PlayerID
function mapcraft_editor:built_in/undo/restore with storage mapcraft_editor:undo arg
