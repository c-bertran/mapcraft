# Let the forceloaded buffer chunks load
scoreboard players remove #cw MC_Calc 1
execute store result storage mapcraft_editor:copy head.wait int 1 run scoreboard players get #cw MC_Calc
data modify storage mapcraft_editor:copy queue append from storage mapcraft_editor:copy head
