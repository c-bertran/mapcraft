# Runs the GUI button the player clicked (MC_Gui trigger), so clicks need no op permission
execute if score @s MC_Gui matches 1 run function mapcraft-editor:built_in/gui/menu/action/home
execute if score @s MC_Gui matches 2 run function mapcraft-editor:built_in/gui/menu/action/selection
execute if score @s MC_Gui matches 3 run function mapcraft-editor:built_in/gui/menu/action/paintbrush
execute if score @s MC_Gui matches 4 run function mapcraft-editor:built_in/gui/menu/action/zone
execute if score @s MC_Gui matches 5 run function mapcraft-editor:built_in/gui/menu/action/cutscene
execute if score @s MC_Gui matches 6 run function mapcraft-editor:built_in/cutscene/create/create
execute if score @s MC_Gui matches 7 run function mapcraft-editor:built_in/cutscene/create/add_point
execute if score @s MC_Gui matches 8 run function mapcraft-editor:built_in/cutscene/create/delete_point
execute if score @s MC_Gui matches 9 run scoreboard players set @s MC_CursorDist 0
execute if score @s MC_Gui matches 10 run scoreboard players set @s MC_CursorDist 1
execute if score @s MC_Gui matches 11 run scoreboard players set @s MC_CursorDist 2
execute if score @s MC_Gui matches 12 run scoreboard players set @s MC_CursorDist 3
execute if score @s MC_Gui matches 13 run function mapcraft-editor:built_in/gui/tab/home/fill_block/all
execute if score @s MC_Gui matches 14 run function mapcraft-editor:built_in/gui/tab/home/fill_block/air
execute if score @s MC_Gui matches 15 run function mapcraft-editor:built_in/gui/tab/home/fill_block/block
execute if score @s MC_Gui matches 16 run scoreboard players set @s MC_BrushType 0
execute if score @s MC_Gui matches 17 run scoreboard players set @s MC_BrushType 1
execute if score @s MC_Gui matches 18 run scoreboard players set @s MC_BrushType 2
execute if score @s MC_Gui matches 19 run scoreboard players set @s MC_BrushWidth 1
execute if score @s MC_Gui matches 20 run scoreboard players set @s MC_BrushWidth 3
execute if score @s MC_Gui matches 21 run scoreboard players set @s MC_BrushWidth 5
execute if score @s MC_Gui matches 22 run scoreboard players set @s MC_BrushWidth 7
execute if score @s MC_Gui matches 23 run scoreboard players set @s MC_BrushWidth 9
execute if score @s MC_Gui matches 24 run scoreboard players set @s MC_BrushWidth 11
execute if score @s MC_Gui matches 25 run function mapcraft-editor:built_in/gui/tab/selection/launch/fill
execute if score @s MC_Gui matches 26 run function mapcraft-editor:built_in/gui/tab/selection/launch/replace
execute if score @s MC_Gui matches 27 run function mapcraft-editor:built_in/gui/tab/selection/launch/shape
execute if score @s MC_Gui matches 28 run function mapcraft-editor:built_in/gui/tab/selection/launch/copy
execute if score @s MC_Gui matches 29 run function mapcraft-editor:built_in/gui/tab/selection/launch/paste
execute if score @s MC_Gui matches 30 run function mapcraft-editor:built_in/gui/tab/selection/launch/cut
execute if score @s MC_Gui matches 31 run function mapcraft-editor:built_in/gui/tab/selection/launch/delete
execute if score @s MC_Gui matches 32 run function mapcraft-editor:built_in/copy/angle/calc/add_90degree
execute if score @s MC_Gui matches 33 run function mapcraft-editor:built_in/copy/angle/calc/rem_90degree
execute if score @s MC_Gui matches 34 run scoreboard players set @s MC_FillShape 0
execute if score @s MC_Gui matches 35 run scoreboard players set @s MC_FillShape 1
execute if score @s MC_Gui matches 36 run scoreboard players set @s MC_FillShape 2
execute if score @s MC_Gui matches 34..36 run tag @s remove mapcraft.shape.off
execute if score @s MC_Gui matches 41 run tag @s add mapcraft.shape.off
execute if score @s MC_Gui matches 42 run scoreboard players reset @s MC_ZoneEdit
execute if score @s MC_Gui matches 42 run function mapcraft-editor:built_in/gui/tab/zone/main
execute if score @s MC_Gui matches 43 run function mapcraft-editor:sync/manual
execute if score @s MC_Gui matches 37 run function mapcraft-editor:built_in/zone/create
execute if score @s MC_Gui matches 38 run function mapcraft-editor:undo
execute if score @s MC_Gui matches 39 run function mapcraft-editor:overlay/on
execute if score @s MC_Gui matches 40 run function mapcraft-editor:overlay/off
execute if score @s MC_Gui matches 44 run function mapcraft-editor:built_in/gui/menu/action/npc
execute if score @s MC_Gui matches 45 run function mapcraft-editor:built_in/npc/place {cmd:"place"}
execute if score @s MC_Gui matches 46 run function mapcraft-editor:built_in/npc/place {cmd:"add"}
execute if score @s MC_Gui matches 100000.. run function mapcraft-editor:built_in/gui/ovdialog
scoreboard players set @s MC_Gui 0
