# @s: camera of a finished instance, or of one whose first frame never loaded
tag @s add mapcraft.cutscene.this
execute as @a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId at @s run function mapcraft:built_in/cutscene/leave
execute as @e[tag=mapcraft.cutscene.actor] if score @s MC_CutsceneId = #id MC_CutsceneId run function mapcraft:built_in/cutscene/actor/remove
execute store result storage mapcraft:tmp cs.id int 1 run scoreboard players get @s MC_CutsceneNum
function mapcraft:built_in/cutscene/forget with storage mapcraft:tmp cs
# Timed out while waiting: still in the chunk init kept
execute if entity @s[tag=mapcraft.cutscene.hold] run forceload remove ~ ~
kill @s

