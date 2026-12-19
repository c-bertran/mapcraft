# Add a job to the queue. In storage mapcraft-editor:job new:
#	required: id (int, one job per id), x1 y1 z1 x2 y2 z2 (ints, x1<=x2 ...), or boxes:[{x1,y1,z1,x2,y2,z2},...] (sub-boxes done in order, same block/tail)
#	optional: kind "fill"|"kill" ("fill"), block ("minecraft:air"), tail (text after the block: "", " keep", " replace <filter>").
data modify storage mapcraft-editor:job def set value {kind:"fill",block:"minecraft:air",tail:"",done:0}
data modify storage mapcraft-editor:job def merge from storage mapcraft-editor:job new
data modify storage mapcraft-editor:job new set from storage mapcraft-editor:job def
execute unless data storage mapcraft-editor:job new.boxes run function mapcraft-editor:built_in/fill/box_one with storage mapcraft-editor:job new
# The current box is boxes[0]
data modify storage mapcraft-editor:job new merge from storage mapcraft-editor:job new.boxes[0]
data modify storage mapcraft-editor:job new.cx set from storage mapcraft-editor:job new.x1
data modify storage mapcraft-editor:job new.cy set from storage mapcraft-editor:job new.y1

# Total slices of every box (same rule as fill/step)
scoreboard players set #sum MC_Calc 0
execute store result score #max MC_Calc run gamerule max_block_modifications
data modify storage mapcraft-editor:job rest set from storage mapcraft-editor:job new.boxes
function mapcraft-editor:built_in/fill/count
execute store result storage mapcraft-editor:job new.total int 1 run scoreboard players get #sum MC_Calc

function mapcraft-editor:built_in/fill/enqueue_store with storage mapcraft-editor:job new
