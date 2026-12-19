# Macro {lo,hi,w,n}: size (hi - lo + 1) and tile count of one axis of storage mapcraft-editor:copy new
$execute store result score #a MC_Calc run data get storage mapcraft-editor:copy new.$(hi)
$execute store result score #b MC_Calc run data get storage mapcraft-editor:copy new.$(lo)
scoreboard players operation #a MC_Calc -= #b MC_Calc
scoreboard players add #a MC_Calc 1
$execute store result storage mapcraft-editor:copy new.$(w) int 1 run scoreboard players get #a MC_Calc
scoreboard players add #a MC_Calc 31
scoreboard players operation #a MC_Calc /= #c32 MC_Calc
$execute store result storage mapcraft-editor:copy new.$(n) int 1 run scoreboard players get #a MC_Calc
