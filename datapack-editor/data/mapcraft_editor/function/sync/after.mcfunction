# One tick after a load (mapcraft_editor_data:sync has set #applied): retry while an in-game edit is not in the files yet
execute unless score #tries mapcraft.sync matches 1.. run return 0
execute if score #applied mapcraft.sync >= #sent mapcraft.sync run return run scoreboard players reset #tries mapcraft.sync
execute if score #tries mapcraft.sync matches 3.. run return run scoreboard players reset #tries mapcraft.sync
schedule function mapcraft_editor:sync/reload 20t replace
