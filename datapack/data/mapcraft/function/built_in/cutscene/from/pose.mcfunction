# @s: camera. Sets mapcraft:tmp cs to the frame its viewers wait at: the start tick, or the last frame when it is past the end.
scoreboard players operation #g MC_Calc = @s MC_CutsceneActor
execute if score #g MC_Calc > @s MC_CutsceneLen run scoreboard players operation #g MC_Calc = @s MC_CutsceneLen
execute store result storage mapcraft:tmp cs.t int 1 run scoreboard players get #g MC_Calc
execute store result storage mapcraft:tmp cs.id int 1 run scoreboard players get @s MC_CutsceneNum
