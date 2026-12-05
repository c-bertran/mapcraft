# @s: fresh camera, #cs = the asked tick. MC_CutsceneActor (unused by a camera) keeps the start tick, at most one past the last.
scoreboard players operation @s MC_CutsceneActor = #cs MC_Calc
scoreboard players operation #g MC_Calc = @s MC_CutsceneLen
scoreboard players add #g MC_Calc 1
execute if score @s MC_CutsceneActor > #g MC_Calc run scoreboard players operation @s MC_CutsceneActor = #g MC_Calc
tag @s remove mapcraft.cutscene.fresh
function mapcraft:built_in/cutscene/from/pose
