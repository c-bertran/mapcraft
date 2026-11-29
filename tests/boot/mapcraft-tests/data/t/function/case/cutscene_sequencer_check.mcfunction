execute if score #t_actor MC_Calc matches 1 run say PASS:cutscene_actor_spawn
execute unless score #t_actor MC_Calc matches 1 run say FAIL:cutscene_actor_spawn
execute if score #t_actor_move MC_Calc matches 1 run say PASS:cutscene_actor_move
execute unless score #t_actor_move MC_Calc matches 1 run say FAIL:cutscene_actor_move
execute if score #t_actor MC_Calc matches 1 unless entity @e[tag=mapcraft.cutscene.actor] run say PASS:cutscene_actor_finish
execute unless score #t_actor MC_Calc matches 1 run say FAIL:cutscene_actor_finish_missing
execute if entity @e[tag=mapcraft.cutscene.actor] run say FAIL:cutscene_actor_finish
execute if score #t_cut MC_Calc matches 1 if score #t_after_cut MC_Calc matches 1 run say PASS:cutscene_cut_duration
execute unless score #t_cut MC_Calc matches 1 run say FAIL:cutscene_cut_zero
execute unless score #t_after_cut MC_Calc matches 1 run say FAIL:cutscene_cut_restore
execute unless data storage mapcraft:cutscene actors.c77 run say PASS:cutscene_actor_forget
execute if data storage mapcraft:cutscene actors.c77 run say FAIL:cutscene_actor_forget
