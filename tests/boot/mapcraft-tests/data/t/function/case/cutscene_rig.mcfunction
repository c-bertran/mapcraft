# The rig actor 5 carries its two parts as passengers, the arm one tagged by its id
scoreboard players set #t_r MC_Calc 0
execute as @e[tag=mapcraft.cutscene.actor,scores={MC_CutsceneNum=77,MC_CutsceneActor=5}] on passengers run scoreboard players add #t_r MC_Calc 1
execute if score #t_r MC_Calc matches 2 if entity @e[tag=mapcraft.cutscene.part,tag=mapcraft.cutscene.p.arm] run say PASS:cutscene_rig
execute unless score #t_r MC_Calc matches 2 run say FAIL:cutscene_rig
execute unless entity @e[tag=mapcraft.cutscene.part,tag=mapcraft.cutscene.p.arm] run say FAIL:cutscene_rig
