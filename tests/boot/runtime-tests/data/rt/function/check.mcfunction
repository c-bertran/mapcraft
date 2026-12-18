execute if entity @e[tag=rt.probe] run say FAIL:runtime_guard
execute unless entity @e[tag=rt.probe] run say PASS:runtime_guard
# NPC objectives exist after install
scoreboard players set #rt MC_Npc 5
scoreboard players set #rt MC_NpcId 6
execute if score #rt MC_Npc matches 5 if score #rt MC_NpcId matches 6 run say PASS:npc_objectives
execute unless score #rt MC_Npc matches 5 run say FAIL:npc_objectives
forceload remove all
say RUNTIME:DONE
