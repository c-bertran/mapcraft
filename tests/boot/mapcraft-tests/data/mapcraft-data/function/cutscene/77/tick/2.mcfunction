execute as @e[tag=mapcraft.cutscene.actor] if score @s MC_CutsceneId = #id MC_CutsceneId if score @s MC_CutsceneActor matches 3 run data merge entity @s {Pose:{RightArm:[-90f,0f,0f]}}
execute as @a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId at @s run scoreboard players add #once MC_CutsceneTick 1
