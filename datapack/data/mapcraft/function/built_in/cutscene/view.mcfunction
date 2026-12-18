# @s: viewer of the camera tagged this, run at the camera position
tag @s add mapcraft.cutscene.seen
# Sneaking leaves the camera: wait for the key release, then attach again
execute if predicate {type:"minecraft:entity_properties",entity:"this",predicate:{"minecraft:type_specific/player":{input:{sneak:true}}}} run tag @s add mapcraft.cutscene.off
execute if entity @s[tag=mapcraft.cutscene.off] if predicate {type:"minecraft:entity_properties",entity:"this",predicate:{"minecraft:type_specific/player":{input:{sneak:true}}}} run return run function mapcraft:built_in/cutscene/during
# Attach on the first frame, and again once the player is off the camera
execute if score #t MC_CutsceneTick matches 2.. if entity @s[distance=..2,tag=!mapcraft.cutscene.off] run return run function mapcraft:built_in/cutscene/during
tag @s remove mapcraft.cutscene.off
spectate @e[type=item_display,tag=mapcraft.cutscene.this,limit=1] @s
function mapcraft:built_in/cutscene/during
