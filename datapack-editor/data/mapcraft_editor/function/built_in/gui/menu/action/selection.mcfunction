# Define tag
tag @s add Select
tag @s remove Draw
tag @s remove Trigger
tag @s remove Cutscene
# Cursor color
execute as @e[tag=Cursor,tag=One] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run team join MC_Blue @s
execute as @e[tag=Cursor,tag=One] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run data merge entity @s {transformation:{translation:[0f,0.5f,0f],scale:[1f,1f,1f]}}
# GUI
function mapcraft_editor:built_in/gui/tab/selection/main