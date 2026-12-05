# One tick after a load (mapcraft_editor_data:sync has set #applied): retry while an in-game edit is not in the files yet
execute unless score #tries MC_Sync matches 1.. run return 0
execute if score #applied MC_Sync >= #sent MC_Sync run return run scoreboard players reset #tries MC_Sync
execute if score #tries MC_Sync matches 3.. run return run scoreboard players reset #tries MC_Sync
schedule function mapcraft_editor:sync/reload 20t replace
