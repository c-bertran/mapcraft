# Take the head of the queue, step it (step puts it back at the end unless it is done), then the next one.
data modify storage mapcraft_editor:copy head set from storage mapcraft_editor:copy queue[0]
data remove storage mapcraft_editor:copy queue[0]
function mapcraft_editor:built_in/copy/step
scoreboard players remove #cj MC_Calc 1
execute if score #cj MC_Calc matches 1.. run function mapcraft_editor:built_in/copy/tick_next
