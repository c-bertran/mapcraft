# Overlay dialog codes for zone 7 (marker stands in for the player): 7 starts adding a box (MC_ZoneEdit = -7, free corners), the GUI save sends it and ends the mode; 1 and 2 send enable / disable
kill @e[tag=t_zab]
summon marker 3 70 3 {Tags:["t_zab","MC_Edit"]}
scoreboard players set @e[tag=t_zab] MC_PlayerID 4748
scoreboard players set #sent MC_Sync 30
scoreboard players set @e[tag=t_zab] MC_Gui 100077
execute as @e[tag=t_zab] at @s run function mapcraft_editor:built_in/gui/ovdialog
execute if entity @e[tag=t_zab,tag=Zone,scores={MC_ZoneEdit=-7,MC_CursorClick=0}] run say PASS:zone_add_box_start
execute unless entity @e[tag=t_zab,tag=Zone,scores={MC_ZoneEdit=-7,MC_CursorClick=0}] run say FAIL:zone_add_box_start
# Saving (GUI button 37): numbered line sent, mode ended
scoreboard players set @e[tag=t_zab] MC_CursorX1 1
scoreboard players set @e[tag=t_zab] MC_CursorX2 4
execute as @e[tag=t_zab] at @s run function mapcraft_editor:built_in/zone/create
execute store result score #t_c MC_Calc run schedule clear mapcraft_editor:sync/reload
execute if score #sent MC_Sync matches 31 if score #t_c MC_Calc matches 1 run say PASS:zone_add_box_send
execute unless score #sent MC_Sync matches 31 run say FAIL:zone_add_box_send
execute unless score #t_c MC_Calc matches 1 run say FAIL:zone_add_box_send
execute if score @e[tag=t_zab,limit=1] MC_ZoneEdit matches -7 run say FAIL:zone_add_box_end
execute unless score @e[tag=t_zab,limit=1] MC_ZoneEdit matches -7 run say PASS:zone_add_box_end
# Enable (1) then disable (2): one numbered line each
scoreboard players set @e[tag=t_zab] MC_Gui 100071
execute as @e[tag=t_zab] run function mapcraft_editor:built_in/gui/ovdialog
scoreboard players set @e[tag=t_zab] MC_Gui 100072
execute as @e[tag=t_zab] run function mapcraft_editor:built_in/gui/ovdialog
schedule clear mapcraft_editor:sync/reload
execute if score #sent MC_Sync matches 33 run say PASS:zone_enable_disable
execute unless score #sent MC_Sync matches 33 run say FAIL:zone_enable_disable
kill @e[tag=t_zab]
