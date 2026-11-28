# Remove both boxes (selection + copy) of the player @s
execute store result storage mapcraft_editor:box cur.id int 1 run scoreboard players get @s MC_PlayerID
function mapcraft_editor:built_in/box/kill with storage mapcraft_editor:box cur
