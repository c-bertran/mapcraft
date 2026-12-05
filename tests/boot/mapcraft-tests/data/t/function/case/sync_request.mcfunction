# A request written by the app runs once: only a number above the last one runs it (the boot server has no player, so the target is a marker).
scoreboard players reset #request MC_Sync
scoreboard players set #t_r MC_Calc 0
function mapcraft_editor:sync/request {n:100,run:"scoreboard players add #t_r MC_Calc 1"}
function mapcraft_editor:sync/request {n:100,run:"scoreboard players add #t_r MC_Calc 1"}
function mapcraft_editor:sync/request {n:50,run:"scoreboard players add #t_r MC_Calc 1"}
execute if score #t_r MC_Calc matches 1 if score #request MC_Sync matches 100 run say PASS:sync_request_once
execute unless score #t_r MC_Calc matches 1 run say FAIL:sync_request_once
function mapcraft_editor:sync/request {n:101,run:"scoreboard players add #t_r MC_Calc 1"}
execute if score #t_r MC_Calc matches 2 if score #request MC_Sync matches 101 run say PASS:sync_request_next
execute unless score #t_r MC_Calc matches 2 run say FAIL:sync_request_next
scoreboard players reset #request MC_Sync
