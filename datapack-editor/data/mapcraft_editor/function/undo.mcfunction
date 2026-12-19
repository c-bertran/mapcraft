# Undo the last fill, paste or brush dab of the player (one level). Run as the player.
execute store result storage mapcraft-editor:undo arg.id int 1 run scoreboard players get @s MC_PlayerID
function mapcraft-editor:built_in/undo/restore with storage mapcraft-editor:undo arg
