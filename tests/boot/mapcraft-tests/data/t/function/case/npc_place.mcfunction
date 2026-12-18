# The NPC place button (MC_Gui 45) runs as a marker stand-in: it must not break the tick (no chat reader here, so only check it runs)
kill @e[tag=t_npc]
summon marker 0 70 0 {Tags:["t_npc"]}
scoreboard players set @e[tag=t_npc] MC_Gui 45
execute as @e[tag=t_npc] run function mapcraft_editor:built_in/gui/click
execute as @e[tag=t_npc] if score @s MC_Gui matches 0 run say PASS:npc_place
execute as @e[tag=t_npc] unless score @s MC_Gui matches 0 run say FAIL:npc_place
kill @e[tag=t_npc]
