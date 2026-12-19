# Jobs go through the fill queue (ids stand in for players); results are compared in t:case/fill_check
fill 100 100 20 140 105 120 dirt
fill 100 100 121 140 105 220 dirt
data modify storage mapcraft-editor:job new set value {id:9001,block:"minecraft:dirt",x1:0,y1:100,z1:20,x2:40,y2:105,z2:220}
function mapcraft-editor:built_in/fill/enqueue

fill 50 100 20 54 100 24 stone
fill 50 101 20 54 101 24 cobblestone
fill 60 100 20 64 100 24 dirt
fill 60 101 20 64 101 24 cobblestone
data modify storage mapcraft-editor:job new set value {id:9002,block:"minecraft:dirt",tail:" replace minecraft:stone",x1:50,y1:100,z1:20,x2:54,y2:102,z2:24}
function mapcraft-editor:built_in/fill/enqueue

fill 70 100 20 74 100 24 stone
fill 70 101 20 74 101 24 air
fill 80 100 20 84 100 24 stone
fill 80 101 20 84 101 24 dirt
data modify storage mapcraft-editor:job new set value {id:9003,block:"minecraft:dirt",tail:" keep",x1:70,y1:100,z1:20,x2:74,y2:101,z2:24}
function mapcraft-editor:built_in/fill/enqueue

fill 90 100 20 94 103 24 stone
fill 100 110 40 104 113 44 stone
fill 100 110 40 100 113 44 dirt
fill 104 110 40 104 113 44 dirt
fill 100 110 40 104 113 40 dirt
fill 100 110 44 104 113 44 dirt
data modify storage mapcraft-editor:job new set value {id:9004,block:"minecraft:dirt",x1:90,y1:100,z1:20,x2:94,y2:103,z2:24}
function mapcraft-editor:built_in/fill/shape_wall with storage mapcraft-editor:job new
function mapcraft-editor:built_in/fill/enqueue
