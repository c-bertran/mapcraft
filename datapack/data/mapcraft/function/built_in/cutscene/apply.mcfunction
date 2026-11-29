# @s: camera, #id and #t identify its instance and current tick
execute if score #t MC_CutsceneTick matches 1.. as @e[tag=mapcraft.cutscene.actor] if score @s MC_CutsceneId = #id MC_CutsceneId at @s run function mapcraft:built_in/cutscene/actor/tick
execute store result storage mapcraft:tmp cs.id int 1 run scoreboard players get @s MC_CutsceneNum
execute store result storage mapcraft:tmp cs.t int 1 run scoreboard players get @s MC_CutsceneTick
function mapcraft:built_in/cutscene/frame with storage mapcraft:tmp cs
execute as @e[tag=mapcraft.cutscene.actor] if score @s MC_CutsceneId = #id MC_CutsceneId run tag @s add mapcraft.cutscene.actor.seen
tag @s add mapcraft.cutscene.this
execute as @a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId at @s run function mapcraft:built_in/cutscene/view
tag @s remove mapcraft.cutscene.this
