# The camera survived, reached the first frame and plays; its chunk ticket is gone
execute store success score #t_f MC_Calc run forceload query 1000 1000
execute if entity @e[type=item_display,tag=mapcraft.cutscene.n77,scores={MC_CutsceneTick=1..}] if score #t_f MC_Calc matches 0 run say PASS:cutscene_far
execute unless entity @e[type=item_display,tag=mapcraft.cutscene.n77,scores={MC_CutsceneTick=1..}] run say FAIL:cutscene_far
execute if score #t_f MC_Calc matches 1 run say FAIL:cutscene_far
