# Ray from the player's own eyes (the cursor display has no eye height)
scoreboard players operation #cursor_owner MC_Calc = @s MC_PlayerID
execute anchored eyes positioned ^ ^ ^10 as @e[tag=Cursor,tag=Allowed_Movement] if score @s MC_CursorTemp = #cursor_owner MC_Calc run tp @s ~ ~ ~
function mapcraft_editor:built_in/cursor/tp/align_draw
