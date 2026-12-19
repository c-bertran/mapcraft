# Initialize
bossbar set mapcraft-editor:progress players @s
bossbar set mapcraft-editor:progress visible false
tag @s add MC_Edit
scoreboard players set @s MC_CursorClick 0

# Screen GUI
function mapcraft-editor:built_in/cursor/gui
