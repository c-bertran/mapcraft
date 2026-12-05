# @s: actor belonging to the current camera instance
tag @s add mapcraft.cutscene.actor.seen
scoreboard players add @s MC_CutsceneTick 1
execute if score @s MC_CutsceneTick > @s MC_CutsceneLen run return run function mapcraft:built_in/cutscene/actor/remove
execute store result storage mapcraft:tmp csActor.c int 1 run scoreboard players get @s MC_CutsceneNum
execute store result storage mapcraft:tmp csActor.a int 1 run scoreboard players get @s MC_CutsceneActor
execute store result storage mapcraft:tmp csActor.f int 1 run scoreboard players get @s MC_CutsceneTick
function mapcraft:built_in/cutscene/actor/frame with storage mapcraft:tmp csActor
