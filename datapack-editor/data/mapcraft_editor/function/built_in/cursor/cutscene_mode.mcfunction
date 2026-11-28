# Initialize
bossbar set mapcraft_editor:progress players @s
bossbar set mapcraft_editor:progress visible false
tag @s add MC_Edit
scoreboard players set @s MC_CursorClick 0

# Screen GUI
function mapcraft_editor:built_in/cursor/gui
