# Respawn: a living player with deaths not seen yet (MC_Death) runs built_in/flow/respawn, flow 13 counts it (a marker stands in for the player)
scoreboard players set #fl_respawn MC_Calc 0
summon marker 0 70 0 {Tags:["t_rsp"]}
scoreboard players set @e[tag=t_rsp] MC_Death 1
execute as @e[tag=t_rsp] at @s run function mapcraft:built_in/flow/respawn
execute if score #fl_respawn MC_Calc matches 1 unless score @e[tag=t_rsp,limit=1] MC_Death matches 1.. run say PASS:flow_respawn
execute unless score #fl_respawn MC_Calc matches 1 run say FAIL:flow_respawn
execute if score @e[tag=t_rsp,limit=1] MC_Death matches 1.. run say FAIL:flow_respawn
kill @e[tag=t_rsp]
# Starting values (zone/init, flow/load): kept while the author did not change them, applied once the editor changed them (#init stamps)
scoreboard players operation #t_fa MC_Calc = #f_a MC_Flag
scoreboard players set #off1 MC_Zone 1
scoreboard players set #init1 MC_Zone 0
scoreboard players set #off2 MC_Flow 1
scoreboard players set #init2 MC_Flow 0
scoreboard players set #f_a MC_Flag 5
scoreboard players set #init.f_a MC_Flag 0
function mapcraft-data:zone/init
function mapcraft-data:flow/load
execute if score #off1 MC_Zone matches 1 if score #off2 MC_Flow matches 1 if score #f_a MC_Flag matches 5 run say PASS:start_kept
execute unless score #off1 MC_Zone matches 1 run say FAIL:start_kept
execute unless score #off2 MC_Flow matches 1 run say FAIL:start_kept
execute unless score #f_a MC_Flag matches 5 run say FAIL:start_kept
# The author's values were disabled / 9 before: the editor's values (enabled, 0) apply, and the stamps follow
scoreboard players set #init1 MC_Zone 1
scoreboard players set #init2 MC_Flow 1
scoreboard players set #init.f_a MC_Flag 9
function mapcraft-data:zone/init
function mapcraft-data:flow/load
execute if score #off1 MC_Zone matches 0 if score #init1 MC_Zone matches 0 if score #off2 MC_Flow matches 0 if score #init2 MC_Flow matches 0 if score #f_a MC_Flag matches 0 if score #init.f_a MC_Flag matches 0 run say PASS:start_applied
execute unless score #off1 MC_Zone matches 0 run say FAIL:start_applied
execute unless score #off2 MC_Flow matches 0 run say FAIL:start_applied
execute unless score #f_a MC_Flag matches 0 run say FAIL:start_applied
execute unless score #init1 MC_Zone matches 0 run say FAIL:start_applied
scoreboard players operation #f_a MC_Flag = #t_fa MC_Calc
