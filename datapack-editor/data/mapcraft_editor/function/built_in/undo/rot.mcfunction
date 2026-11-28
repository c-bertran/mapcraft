# Rotate the offset (#rx,#rz) by #r quarter turns clockwise (same mapping as copy/step_paste)
scoreboard players operation #t MC_Calc = #rx MC_Calc
execute if score #r MC_Calc matches 1 run scoreboard players operation #rx MC_Calc = #rz MC_Calc
execute if score #r MC_Calc matches 1 run scoreboard players operation #rx MC_Calc *= -1 MC_Calc
execute if score #r MC_Calc matches 1 run scoreboard players operation #rz MC_Calc = #t MC_Calc
execute if score #r MC_Calc matches 2 run scoreboard players operation #rx MC_Calc *= -1 MC_Calc
execute if score #r MC_Calc matches 2 run scoreboard players operation #rz MC_Calc *= -1 MC_Calc
execute if score #r MC_Calc matches 3 run scoreboard players operation #rx MC_Calc = #rz MC_Calc
execute if score #r MC_Calc matches 3 run scoreboard players operation #rz MC_Calc = #t MC_Calc
execute if score #r MC_Calc matches 3 run scoreboard players operation #rz MC_Calc *= -1 MC_Calc
