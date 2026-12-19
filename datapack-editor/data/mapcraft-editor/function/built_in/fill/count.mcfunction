# Slices of rest[0] added to #sum, then the next box
data modify storage mapcraft-editor:job box set from storage mapcraft-editor:job rest[0]
data remove storage mapcraft-editor:job rest[0]
execute store result score #x1 MC_Calc run data get storage mapcraft-editor:job box.x1
execute store result score #w MC_Calc run data get storage mapcraft-editor:job box.x2
scoreboard players operation #w MC_Calc -= #x1 MC_Calc
scoreboard players add #w MC_Calc 1
execute store result score #d MC_Calc run data get storage mapcraft-editor:job box.z2
execute store result score #a MC_Calc run data get storage mapcraft-editor:job box.z1
scoreboard players operation #d MC_Calc -= #a MC_Calc
scoreboard players add #d MC_Calc 1
execute store result score #h MC_Calc run data get storage mapcraft-editor:job box.y2
execute store result score #a MC_Calc run data get storage mapcraft-editor:job box.y1
scoreboard players operation #h MC_Calc -= #a MC_Calc
scoreboard players add #h MC_Calc 1
scoreboard players operation #n MC_Calc = #max MC_Calc
scoreboard players operation #n MC_Calc /= #w MC_Calc
scoreboard players operation #n MC_Calc /= #d MC_Calc
# #n = layers per slice
scoreboard players operation #total MC_Calc = #h MC_Calc
execute if score #n MC_Calc matches 1.. run scoreboard players operation #total MC_Calc += #n MC_Calc
execute if score #n MC_Calc matches 1.. run scoreboard players remove #total MC_Calc 1
execute if score #n MC_Calc matches 1.. run scoreboard players operation #total MC_Calc /= #n MC_Calc
# one layer is too big: columns of whole X rows
execute if score #n MC_Calc matches ..0 run function mapcraft-editor:built_in/fill/total_x
scoreboard players operation #sum MC_Calc += #total MC_Calc
execute if data storage mapcraft-editor:job rest[0] run function mapcraft-editor:built_in/fill/count
