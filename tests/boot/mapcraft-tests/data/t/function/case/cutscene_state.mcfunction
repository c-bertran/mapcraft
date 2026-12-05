# Between tick 2 and the end of the cutscene the armor stand actor has the pose its state at tick 2 set
scoreboard players set #t_s MC_Calc 0
execute store result score #t_s MC_Calc run data get entity @e[tag=mapcraft.cutscene.actor,scores={MC_CutsceneNum=77,MC_CutsceneActor=3},limit=1] Pose.RightArm[0]
execute if score #t_s MC_Calc matches -90 run say PASS:cutscene_state
execute unless score #t_s MC_Calc matches -90 run say FAIL:cutscene_state
