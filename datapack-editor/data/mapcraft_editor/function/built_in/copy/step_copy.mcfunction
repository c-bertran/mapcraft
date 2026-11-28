# Copy one tile into the clipboard area of the buffer dimension and save it as a structure template
function mapcraft_editor:built_in/copy/tile
function mapcraft_editor:built_in/copy/save with storage mapcraft_editor:copy head
function mapcraft_editor:built_in/copy/next
execute if score #end MC_Calc matches 0 run return run data modify storage mapcraft_editor:copy queue append from storage mapcraft_editor:copy head
data modify storage mapcraft_editor:copy head merge value {ph:"paste",i:0,j:0,k:0}
execute store result score #a MC_Calc run data get storage mapcraft_editor:copy head.cut
execute if score #a MC_Calc matches 1 run function mapcraft_editor:built_in/copy/cut_start with storage mapcraft_editor:copy head
data modify storage mapcraft_editor:copy queue append from storage mapcraft_editor:copy head
