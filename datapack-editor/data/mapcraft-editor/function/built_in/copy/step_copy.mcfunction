# Copy one tile into the clipboard area of the buffer dimension and save it as a structure template
function mapcraft-editor:built_in/copy/tile
function mapcraft-editor:built_in/copy/save with storage mapcraft-editor:copy head
function mapcraft-editor:built_in/copy/next
execute if score #end MC_Calc matches 0 run return run data modify storage mapcraft-editor:copy queue append from storage mapcraft-editor:copy head
data modify storage mapcraft-editor:copy head merge value {ph:"paste",i:0,j:0,k:0}
execute store result score #a MC_Calc run data get storage mapcraft-editor:copy head.cut
execute if score #a MC_Calc matches 1 run function mapcraft-editor:built_in/copy/cut_start with storage mapcraft-editor:copy head
data modify storage mapcraft-editor:copy queue append from storage mapcraft-editor:copy head
