# Copy/paste jobs through structure templates (ids stand in for players). Results are compared in t:case/copy_check
# A: 40x3x5 shape (2 tiles along X), stairs at the origin, marker in tile 2, pasted clockwise_90 around (300,100,0)
fill 200 100 0 239 102 4 air
setblock 200 100 0 oak_stairs[facing=north]
setblock 235 101 3 gold_block
data modify storage mapcraft_editor:copy new set value {id:91,slot:91,dim:"minecraft:overworld",x1:200,y1:100,z1:0,x2:239,y2:102,z2:4,ax:200,ay:100,az:0,px:300,py:100,pz:0,rot:1,cut:0}
function mapcraft_editor:built_in/copy/enqueue
# B: full 32x32x32 tile, copied then placed unrotated at (400,100,0)
fill 200 110 100 231 141 131 stone
data modify storage mapcraft_editor:copy new set value {id:92,slot:92,dim:"minecraft:overworld",x1:200,y1:110,z1:100,x2:231,y2:141,z2:131,ax:200,ay:110,az:100,px:400,py:110,pz:100,rot:0,cut:0}
function mapcraft_editor:built_in/copy/enqueue
# C: a real (random, large) player id: the buffer area comes from the slot given by player/slot, id*2048 would overflow past the world border
fill 200 100 20 201 100 20 air
setblock 201 100 20 emerald_block
summon marker 200 100 20 {Tags:["t_slot"]}
scoreboard players set @e[tag=t_slot] MC_PlayerID -1780437550
execute as @e[tag=t_slot] run function mapcraft_editor:built_in/player/slot
data modify storage mapcraft_editor:copy new set value {id:-1780437550,dim:"minecraft:overworld",x1:200,y1:100,z1:20,x2:201,y2:100,z2:20,ax:200,ay:100,az:20,px:300,py:100,pz:40,rot:0,cut:0}
execute store result storage mapcraft_editor:copy new.slot int 1 run scoreboard players get @e[tag=t_slot,limit=1] MC_EditorSlot
function mapcraft_editor:built_in/copy/enqueue
kill @e[tag=t_slot]
