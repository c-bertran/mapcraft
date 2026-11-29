# Frame t of cutscene 77: x = 2.5 + t, yaw = 9 t (absolute frames, one per tick)
execute as @e[type=item_display,tag=mapcraft.cutscene.n77,limit=1] run scoreboard players operation #t_t MC_Calc = @s MC_CutsceneTick
execute store result score #t_x MC_Calc run data get entity @e[type=item_display,tag=mapcraft.cutscene.n77,limit=1] Pos[0] 10
execute store result score #t_y MC_Calc run data get entity @e[type=item_display,tag=mapcraft.cutscene.n77,limit=1] Rotation[0]
scoreboard players set #t_k MC_Calc 10
scoreboard players operation #t_e MC_Calc = #t_t MC_Calc
scoreboard players operation #t_e MC_Calc *= #t_k MC_Calc
scoreboard players add #t_e MC_Calc 25
scoreboard players set #t_k MC_Calc 9
scoreboard players operation #t_r MC_Calc = #t_t MC_Calc
scoreboard players operation #t_r MC_Calc *= #t_k MC_Calc
execute if score #t_t MC_Calc matches 1..9 if score #t_x MC_Calc = #t_e MC_Calc if score #t_y MC_Calc = #t_r MC_Calc run say PASS:cutscene_frames
execute unless score #t_t MC_Calc matches 1..9 run say FAIL:cutscene_frames
execute unless score #t_x MC_Calc = #t_e MC_Calc run say FAIL:cutscene_frames
execute unless score #t_y MC_Calc = #t_r MC_Calc run say FAIL:cutscene_frames
