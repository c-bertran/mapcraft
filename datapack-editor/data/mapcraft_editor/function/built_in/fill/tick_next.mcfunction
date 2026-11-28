# Take the head of the queue, step it (step puts it back at the end unless it is done), then the next one.
data modify storage mapcraft_editor:job head set from storage mapcraft_editor:job queue[0]
data remove storage mapcraft_editor:job queue[0]
function mapcraft_editor:built_in/fill/step with storage mapcraft_editor:job head
scoreboard players remove #jobs MC_Calc 1
execute if score #jobs MC_Calc matches 1.. run function mapcraft_editor:built_in/fill/tick_next
