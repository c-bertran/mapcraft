# Let the forceloaded buffer chunks load
scoreboard players remove #uw MC_Calc 1
execute store result storage mapcraft-editor:undo head.wait int 1 run scoreboard players get #uw MC_Calc
data modify storage mapcraft-editor:undo queue append from storage mapcraft-editor:undo head
