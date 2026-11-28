tag @s remove Switch
tag @s add Is_Drawing_Cursor
execute at @e[tag=Cursor,tag=One] if score @e[tag=Cursor,tag=One,distance=..0.01,sort=nearest,limit=1] MC_CursorTemp = @s MC_PlayerID run scoreboard players set @e[tag=Cursor,tag=One,distance=..0.01,sort=nearest,limit=1] MC_IsMove 1
function mapcraft_editor:built_in/undo/brush_area
function mapcraft_editor:built_in/undo/load with storage mapcraft_editor:undo arg
