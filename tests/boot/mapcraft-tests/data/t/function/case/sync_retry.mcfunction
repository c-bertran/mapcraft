# In-game edit -> reload until the app wrote it (#applied >= #sent), 3 reloads at most. The scheduled reload is cleared before it runs.
scoreboard players set #sent mapcraft.sync 4
scoreboard players set #applied mapcraft.sync 4
summon marker 0 70 0 {Tags:["t_sync"]}
execute as @e[tag=t_sync] run function mapcraft_editor:sync/sent
kill @e[tag=t_sync]
execute store result score #t_c MC_Calc run schedule clear mapcraft_editor:sync/reload
execute if score #sent mapcraft.sync matches 5 if score #tries mapcraft.sync matches 0 if score #t_c MC_Calc matches 1 run say PASS:sync_sent
execute unless score #sent mapcraft.sync matches 5 run say FAIL:sync_sent
execute unless score #t_c MC_Calc matches 1 run say FAIL:sync_sent
# After a reload the app has not caught up: retry
scoreboard players set #tries mapcraft.sync 1
function mapcraft_editor:sync/after
execute store result score #t_c MC_Calc run schedule clear mapcraft_editor:sync/reload
execute if score #t_c MC_Calc matches 1 if score #tries mapcraft.sync matches 1 run say PASS:sync_retry
execute unless score #t_c MC_Calc matches 1 run say FAIL:sync_retry
# Third reload still behind: give up
scoreboard players set #tries mapcraft.sync 3
function mapcraft_editor:sync/after
execute store result score #t_c MC_Calc run schedule clear mapcraft_editor:sync/reload
execute if score #t_c MC_Calc matches 0 unless score #tries mapcraft.sync matches 1.. run say PASS:sync_give_up
execute unless score #t_c MC_Calc matches 0 run say FAIL:sync_give_up
execute if score #tries mapcraft.sync matches 1.. run say FAIL:sync_give_up
# The app caught up: stop
scoreboard players set #tries mapcraft.sync 1
scoreboard players set #applied mapcraft.sync 5
function mapcraft_editor:sync/after
execute store result score #t_c MC_Calc run schedule clear mapcraft_editor:sync/reload
execute if score #t_c MC_Calc matches 0 unless score #tries mapcraft.sync matches 1.. run say PASS:sync_caught_up
execute unless score #t_c MC_Calc matches 0 run say FAIL:sync_caught_up
# A manual reload (no edit pending) never retries
scoreboard players set #applied mapcraft.sync 0
function mapcraft_editor:sync/after
execute store result score #t_c MC_Calc run schedule clear mapcraft_editor:sync/reload
execute if score #t_c MC_Calc matches 0 run say PASS:sync_manual
execute unless score #t_c MC_Calc matches 0 run say FAIL:sync_manual
