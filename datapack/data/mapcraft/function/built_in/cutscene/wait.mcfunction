# A camera sent to an unloaded chunk is lost to selectors, so it waits here until the chunk of
# the first frame is loaded (goto sent the viewers there); the map data ready then moves it (tick 0)
scoreboard players add @s MC_CutsceneTick 1
execute if score @s MC_CutsceneTick matches 0 run return run function mapcraft:built_in/cutscene/finish
execute as @a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId run tag @s add mapcraft.cutscene.seen
execute if entity @s[tag=mapcraft.cutscene.from] run return run function mapcraft:built_in/cutscene/from/ready
data modify storage mapcraft:tmp cs.fn set value "ready"
function mapcraft:built_in/cutscene/call with storage mapcraft:tmp cs
# Moved: free the chunk it waited in (~ is still there)
execute if score @s MC_CutsceneTick matches 0 if entity @s[tag=mapcraft.cutscene.hold] run forceload remove ~ ~
execute if score @s MC_CutsceneTick matches 0 run tag @s remove mapcraft.cutscene.hold
execute if score @s MC_CutsceneTick matches 0 run scoreboard players set #t MC_CutsceneTick 0
execute if score @s MC_CutsceneTick matches 0 at @s run function mapcraft:built_in/cutscene/apply
