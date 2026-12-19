# Remove both boxes (selection + copy) of the player @s
execute store result storage mapcraft-editor:box cur.id int 1 run scoreboard players get @s MC_PlayerID
function mapcraft-editor:built_in/box/kill with storage mapcraft-editor:box cur
