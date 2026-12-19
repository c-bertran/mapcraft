# #total = layers * ceil(width / rows per slice)
scoreboard players operation #n MC_Calc = #max MC_Calc
scoreboard players operation #n MC_Calc /= #d MC_Calc
execute if score #n MC_Calc matches ..0 run scoreboard players set #n MC_Calc 1
scoreboard players operation #w MC_Calc += #n MC_Calc
scoreboard players remove #w MC_Calc 1
scoreboard players operation #w MC_Calc /= #n MC_Calc
scoreboard players operation #total MC_Calc = #h MC_Calc
scoreboard players operation #total MC_Calc *= #w MC_Calc
