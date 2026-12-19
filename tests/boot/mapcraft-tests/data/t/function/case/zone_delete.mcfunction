# Overlay dialog codes for zone 4 (marker stands in for the player): 5 only asks (the confirmation), 6 sends the delete to the app
kill @e[tag=t_del]
summon marker 0 70 0 {Tags:["t_del"]}
scoreboard players set @e[tag=t_del] MC_Gui 100045
execute as @e[tag=t_del] run function mapcraft-editor:built_in/gui/ovdialog
execute if data storage mapcraft-editor:ov {id:4,c6:100046} run say PASS:zone_delete_ask
execute unless data storage mapcraft-editor:ov {id:4,c6:100046} run say FAIL:zone_delete_ask
kill @e[tag=t_del]
