# Undo of a queued fill (id 9005 stands in for a player): 4x4x4 over a pattern, a reference copy stays untouched at x 136
fill 130 120 30 133 123 33 stone
fill 131 121 31 132 122 32 cobblestone
setblock 130 120 30 gold_block
clone 130 120 30 133 123 33 136 120 30
data modify storage mapcraft-editor:undo new set value {k:"job",id:9005,slot:3,dim:"minecraft:overworld",x1:130,y1:120,z1:30,x2:133,y2:123,z2:33,p:{id:9005,block:"minecraft:dirt",x1:130,y1:120,z1:30,x2:133,y2:123,z2:33}}
function mapcraft-editor:built_in/undo/begin
