# as the clicker: show the dialog of the overlay label tagged mapcraft.ovhit (generated <id>_dialog runs as the player)
execute store result storage mapcraft_editor:ov id int 1 run scoreboard players get @e[type=interaction,tag=mapcraft.ovhit,limit=1] mapcraft.ovid
execute if entity @e[type=interaction,tag=mapcraft.ovhit,tag=mapcraft.ovk.trigger] run function mapcraft_editor:overlay/dialog/trigger_open with storage mapcraft_editor:ov
execute if entity @e[type=interaction,tag=mapcraft.ovhit,tag=mapcraft.ovk.cutscenekey] run function mapcraft_editor:overlay/dialog/cutscene_open with storage mapcraft_editor:ov
