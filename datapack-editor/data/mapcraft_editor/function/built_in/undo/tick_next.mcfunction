data modify storage mapcraft-editor:undo head set from storage mapcraft-editor:undo queue[0]
data remove storage mapcraft-editor:undo queue[0]
function mapcraft-editor:built_in/undo/step
scoreboard players remove #uc MC_Calc 1
execute if score #uc MC_Calc matches 1.. run function mapcraft-editor:built_in/undo/tick_next
