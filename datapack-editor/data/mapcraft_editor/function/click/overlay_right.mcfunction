# as an overlay label interaction that was right-clicked: show the element dialog to the clicker (generated <id>_dialog runs as the player)
execute store result storage mapcraft_editor:ov id int 1 run scoreboard players get @s mapcraft.ovid
execute if entity @s[tag=mapcraft.ovk.trigger] on target run function mapcraft_editor:overlay/dialog/trigger_open with storage mapcraft_editor:ov
data remove entity @s interaction
