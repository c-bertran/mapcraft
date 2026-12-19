# Take the head of the queue, step it (step puts it back at the end unless it is done), then the next one.
data modify storage mapcraft-editor:job head set from storage mapcraft-editor:job queue[0]
data remove storage mapcraft-editor:job queue[0]
function mapcraft-editor:built_in/fill/step with storage mapcraft-editor:job head
scoreboard players remove #jobs MC_Calc 1
execute if score #jobs MC_Calc matches 1.. run function mapcraft-editor:built_in/fill/tick_next
