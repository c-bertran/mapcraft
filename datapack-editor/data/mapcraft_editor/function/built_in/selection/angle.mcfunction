execute as @e[tag=Cursor,tag=One,tag=Allowed_Movement] if score @s MC_CursorTemp = @p[distance=0] MC_PlayerID run function mapcraft_editor:built_in/cursor/switch_allowed_tag/switch
function mapcraft_editor:built_in/selection/angle/summon
function mapcraft_editor:built_in/cursor/summon
scoreboard players add @s MC_CursorClick 1