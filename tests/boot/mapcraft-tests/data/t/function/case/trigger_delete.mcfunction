# Overlay dialog codes for trigger 4 (marker stands in for the player): 5 only asks (the confirmation), 6 sends the delete to the app (numbered, reload scheduled)
kill @e[tag=t_del]
summon marker 0 70 0 {Tags:["t_del"]}
scoreboard players set #sent mapcraft.sync 20
scoreboard players set @e[tag=t_del] MC_Gui 100045
execute as @e[tag=t_del] run function mapcraft_editor:built_in/gui/ovdialog
execute store result score #t_c MC_Calc run schedule clear mapcraft_editor:sync/reload
execute if score #sent mapcraft.sync matches 20 if score #t_c MC_Calc matches 0 if data storage mapcraft_editor:ov {id:4,c6:100046} run say PASS:trigger_delete_ask
execute unless score #sent mapcraft.sync matches 20 run say FAIL:trigger_delete_ask
execute unless score #t_c MC_Calc matches 0 run say FAIL:trigger_delete_ask
execute unless data storage mapcraft_editor:ov {id:4,c6:100046} run say FAIL:trigger_delete_ask
scoreboard players set @e[tag=t_del] MC_Gui 100046
execute as @e[tag=t_del] run function mapcraft_editor:built_in/gui/ovdialog
execute store result score #t_c MC_Calc run schedule clear mapcraft_editor:sync/reload
execute if score #sent mapcraft.sync matches 21 if score #t_c MC_Calc matches 1 run say PASS:trigger_delete_send
execute unless score #sent mapcraft.sync matches 21 run say FAIL:trigger_delete_send
execute unless score #t_c MC_Calc matches 1 run say FAIL:trigger_delete_send
kill @e[tag=t_del]
