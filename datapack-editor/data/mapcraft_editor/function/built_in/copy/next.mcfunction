# Advance head.i/j/k to the next tile (x fastest); #end = 1 when there is none
scoreboard players set #end MC_Calc 0
execute store result score #i MC_Calc run data get storage mapcraft_editor:copy head.i
execute store result score #j MC_Calc run data get storage mapcraft_editor:copy head.j
execute store result score #k MC_Calc run data get storage mapcraft_editor:copy head.k
scoreboard players add #i MC_Calc 1
execute store result score #n MC_Calc run data get storage mapcraft_editor:copy head.ni
execute if score #i MC_Calc >= #n MC_Calc run scoreboard players set #i MC_Calc 0
execute if score #i MC_Calc matches 0 run scoreboard players add #j MC_Calc 1
execute store result score #n MC_Calc run data get storage mapcraft_editor:copy head.nj
execute if score #j MC_Calc >= #n MC_Calc run scoreboard players add #k MC_Calc 1
execute if score #j MC_Calc >= #n MC_Calc run scoreboard players set #j MC_Calc 0
execute store result score #n MC_Calc run data get storage mapcraft_editor:copy head.nk
execute if score #k MC_Calc >= #n MC_Calc run scoreboard players set #end MC_Calc 1
execute store result storage mapcraft_editor:copy head.i int 1 run scoreboard players get #i MC_Calc
execute store result storage mapcraft_editor:copy head.j int 1 run scoreboard players get #j MC_Calc
execute store result storage mapcraft_editor:copy head.k int 1 run scoreboard players get #k MC_Calc
