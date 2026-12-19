# shortcut: a Z depth larger than max_block_modifications still goes out as one row per slice and fails, max is never that small
scoreboard players operation #n MC_Calc = #max MC_Calc
scoreboard players operation #n MC_Calc /= #d MC_Calc
execute if score #n MC_Calc matches ..0 run scoreboard players set #n MC_Calc 1
scoreboard players operation #sx1 MC_Calc = #cx MC_Calc
scoreboard players operation #sx2 MC_Calc = #cx MC_Calc
scoreboard players operation #sx2 MC_Calc += #n MC_Calc
scoreboard players remove #sx2 MC_Calc 1
scoreboard players operation #sx2 MC_Calc < #x2 MC_Calc
scoreboard players operation #cx MC_Calc = #sx2 MC_Calc
scoreboard players add #cx MC_Calc 1
execute if score #cx MC_Calc > #x2 MC_Calc run scoreboard players add #cy MC_Calc 1
execute if score #cx MC_Calc > #x2 MC_Calc run scoreboard players operation #cx MC_Calc = #x1 MC_Calc
