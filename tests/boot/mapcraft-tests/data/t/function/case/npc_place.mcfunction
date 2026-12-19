# The NPC place/add buttons (MC_Gui 45/46) run as a marker stand-in: they must not break the tick (no chat reader here, so only check they run)
kill @e[tag=t_npc]
summon marker 0 70 0 {Tags:["t_npc"]}
scoreboard players set @e[tag=t_npc] MC_Gui 45
execute as @e[tag=t_npc] run function mapcraft-editor:built_in/gui/click
execute as @e[tag=t_npc] if score @s MC_Gui matches 0 run say PASS:npc_place
execute as @e[tag=t_npc] unless score @s MC_Gui matches 0 run say FAIL:npc_place
scoreboard players set @e[tag=t_npc] MC_Gui 46
execute as @e[tag=t_npc] run function mapcraft-editor:built_in/gui/click
execute as @e[tag=t_npc] if score @s MC_Gui matches 0 run say PASS:npc_add
execute as @e[tag=t_npc] unless score @s MC_Gui matches 0 run say FAIL:npc_add
kill @e[tag=t_npc]
