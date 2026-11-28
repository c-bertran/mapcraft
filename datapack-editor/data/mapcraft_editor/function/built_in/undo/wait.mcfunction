# Let the forceloaded buffer chunks load
scoreboard players remove #uw MC_Calc 1
execute store result storage mapcraft_editor:undo head.wait int 1 run scoreboard players get #uw MC_Calc
data modify storage mapcraft_editor:undo queue append from storage mapcraft_editor:undo head
