# Macro {i,s,w,m,M,z}: tile index i of one axis -> head.m (tile min), head.M (tile max), head.z (tile size); s = source min, w = box size
scoreboard players set #c32 MC_Calc 32
$execute store result score #t MC_Calc run data get storage mapcraft_editor:copy head.$(i)
scoreboard players operation #t MC_Calc *= #c32 MC_Calc
$execute store result score #z MC_Calc run data get storage mapcraft_editor:copy head.$(w)
scoreboard players operation #z MC_Calc -= #t MC_Calc
scoreboard players operation #z MC_Calc < #c32 MC_Calc
$execute store result score #m MC_Calc run data get storage mapcraft_editor:copy head.$(s)
scoreboard players operation #m MC_Calc += #t MC_Calc
$execute store result storage mapcraft_editor:copy head.$(m) int 1 run scoreboard players get #m MC_Calc
$execute store result storage mapcraft_editor:copy head.$(z) int 1 run scoreboard players get #z MC_Calc
scoreboard players operation #m MC_Calc += #z MC_Calc
scoreboard players remove #m MC_Calc 1
$execute store result storage mapcraft_editor:copy head.$(M) int 1 run scoreboard players get #m MC_Calc
