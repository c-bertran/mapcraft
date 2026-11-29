# @s: viewer of the camera tagged this, run at the camera position
tag @s add mapcraft.cutscene.seen
# Attach on the first frame, and again once the player is off the camera (sneaking leaves it)
execute if score #t MC_CutsceneTick matches 2.. if entity @s[distance=..2] run return run function mapcraft:built_in/cutscene/during
spectate @e[type=item_display,tag=mapcraft.cutscene.this,limit=1] @s
function mapcraft:built_in/cutscene/during
