# Sample each active camera tick; flags are checked after the instance ends.
execute if entity @e[tag=mapcraft.cutscene.actor,scores={MC_CutsceneActor=1}] run scoreboard players set #t_actor MC_Calc 1
execute positioned 3.5 -59 3.5 as @e[tag=mapcraft.cutscene.actor,scores={MC_CutsceneActor=1,MC_CutsceneTick=2..}] unless entity @s[distance=..0.1] run scoreboard players set #t_actor_move MC_Calc 1
execute as @e[tag=mapcraft.cutscene.cam,tag=mapcraft.cutscene.n77,scores={MC_CutsceneTick=5}] if data entity @s {teleport_duration:0} run scoreboard players set #t_cut MC_Calc 1
execute as @e[tag=mapcraft.cutscene.cam,tag=mapcraft.cutscene.n77,scores={MC_CutsceneTick=6}] if data entity @s {teleport_duration:3} run scoreboard players set #t_after_cut MC_Calc 1
execute if entity @e[tag=mapcraft.cutscene.cam,tag=mapcraft.cutscene.n77] run schedule function t:case/cutscene_sequencer_observe 1t
