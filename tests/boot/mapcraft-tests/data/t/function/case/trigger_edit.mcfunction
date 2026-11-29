# Edit trigger 7's zone from the overlay dialog (marker stands in for the player): both corners placed and locked on the zone, selection at step 4, then the GUI save ends the edit
kill @e[tag=t_ted]
summon marker 3 70 3 {Tags:["t_ted"]}
scoreboard players set @e[tag=t_ted] MC_PlayerID 4747
# Without the cursor in hand: nothing starts
execute as @e[tag=t_ted] at @s run function mapcraft_editor:overlay/dialog/trigger_edit {id:7,x1:10,y1:70,z1:10,x2:13,y2:72,z2:15}
execute if score @e[tag=t_ted,limit=1] MC_TriggerEdit matches 7 run say FAIL:trigger_edit_needs_cursor
execute unless score @e[tag=t_ted,limit=1] MC_TriggerEdit matches 7 run say PASS:trigger_edit_needs_cursor
tag @e[tag=t_ted] add MC_Edit
execute as @e[tag=t_ted] at @s run function mapcraft_editor:overlay/dialog/trigger_edit {id:7,x1:10,y1:70,z1:10,x2:13,y2:72,z2:15}
# Corners locked on the zone, block centres (display entities never match dx volumes, so read Pos)
execute store result score #t_x1 MC_Calc run data get entity @e[type=item_display,tag=Cursor,tag=One,tag=!Allowed_Movement,scores={MC_CursorTemp=4747},limit=1] Pos[0] 10
execute store result score #t_y1 MC_Calc run data get entity @e[type=item_display,tag=Cursor,tag=One,tag=!Allowed_Movement,scores={MC_CursorTemp=4747},limit=1] Pos[1] 10
execute store result score #t_z1 MC_Calc run data get entity @e[type=item_display,tag=Cursor,tag=One,tag=!Allowed_Movement,scores={MC_CursorTemp=4747},limit=1] Pos[2] 10
execute store result score #t_x2 MC_Calc run data get entity @e[type=item_display,tag=Cursor,tag=Two,tag=!Allowed_Movement,scores={MC_CursorTemp=4747},limit=1] Pos[0] 10
execute store result score #t_y2 MC_Calc run data get entity @e[type=item_display,tag=Cursor,tag=Two,tag=!Allowed_Movement,scores={MC_CursorTemp=4747},limit=1] Pos[1] 10
execute store result score #t_z2 MC_Calc run data get entity @e[type=item_display,tag=Cursor,tag=Two,tag=!Allowed_Movement,scores={MC_CursorTemp=4747},limit=1] Pos[2] 10
execute if score #t_x1 MC_Calc matches 105 if score #t_y1 MC_Calc matches 700 if score #t_z1 MC_Calc matches 105 if score #t_x2 MC_Calc matches 135 if score #t_y2 MC_Calc matches 720 if score #t_z2 MC_Calc matches 155 run say PASS:trigger_edit_corners
execute unless score #t_x1 MC_Calc matches 105 run say FAIL:trigger_edit_corners
execute unless score #t_y1 MC_Calc matches 700 run say FAIL:trigger_edit_corners
execute unless score #t_z1 MC_Calc matches 105 run say FAIL:trigger_edit_corners
execute unless score #t_x2 MC_Calc matches 135 run say FAIL:trigger_edit_corners
execute unless score #t_y2 MC_Calc matches 720 run say FAIL:trigger_edit_corners
execute unless score #t_z2 MC_Calc matches 155 run say FAIL:trigger_edit_corners
execute if entity @e[tag=t_ted,tag=Trigger,scores={MC_TriggerEdit=7,MC_CursorClick=4,MC_CursorX1=10,MC_CursorY1=70,MC_CursorZ1=10,MC_CursorX2=13,MC_CursorY2=72,MC_CursorZ2=15}] run say PASS:trigger_edit_state
execute unless entity @e[tag=t_ted,tag=Trigger,scores={MC_TriggerEdit=7,MC_CursorClick=4,MC_CursorX1=10,MC_CursorY1=70,MC_CursorZ1=10,MC_CursorX2=13,MC_CursorY2=72,MC_CursorZ2=15}] run say FAIL:trigger_edit_state
execute store result score #dx MC_Calc run data get entity @e[type=item_display,tag=Cursor,tag=One,scores={MC_CursorTemp=4747},limit=1] Pos[0] 10
execute store result score #dy MC_Calc run data get entity @e[type=item_display,tag=Cursor,tag=One,scores={MC_CursorTemp=4747},limit=1] Pos[1] 10
execute store result score #dz MC_Calc run data get entity @e[type=item_display,tag=Cursor,tag=One,scores={MC_CursorTemp=4747},limit=1] Pos[2] 10
execute as @e[tag=t_ted] at @s run function mapcraft_editor:built_in/trigger/create
# Saving schedules a real reload (sync/sent): not during the tests
schedule clear mapcraft_editor:sync/reload
execute if score @e[tag=t_ted,limit=1] MC_TriggerEdit matches 7 run say FAIL:trigger_edit_saved
execute unless score @e[tag=t_ted,limit=1] MC_TriggerEdit matches 7 run say PASS:trigger_edit_saved
kill @e[type=item_display,tag=Cursor,scores={MC_CursorTemp=4747}]
kill @e[tag=t_ted]
