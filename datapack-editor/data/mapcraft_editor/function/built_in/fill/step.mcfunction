# One slice of the job in the macro argument: whole Y layers (as many as fit in max_block_modifications), or columns of X rows inside one layer when a layer is too big.
$data modify storage mapcraft_editor:job cur set from storage mapcraft_editor:job jobs."$(id)"
execute store result score #x1 MC_Calc run data get storage mapcraft_editor:job cur.x1
execute store result score #x2 MC_Calc run data get storage mapcraft_editor:job cur.x2
execute store result score #z1 MC_Calc run data get storage mapcraft_editor:job cur.z1
execute store result score #z2 MC_Calc run data get storage mapcraft_editor:job cur.z2
execute store result score #y2 MC_Calc run data get storage mapcraft_editor:job cur.y2
execute store result score #cx MC_Calc run data get storage mapcraft_editor:job cur.cx
execute store result score #cy MC_Calc run data get storage mapcraft_editor:job cur.cy
execute store result score #done MC_Calc run data get storage mapcraft_editor:job cur.done
execute store result score #max MC_Calc run gamerule max_block_modifications
scoreboard players operation #w MC_Calc = #x2 MC_Calc
scoreboard players operation #w MC_Calc -= #x1 MC_Calc
scoreboard players add #w MC_Calc 1
scoreboard players operation #d MC_Calc = #z2 MC_Calc
scoreboard players operation #d MC_Calc -= #z1 MC_Calc
scoreboard players add #d MC_Calc 1
scoreboard players operation #n MC_Calc = #max MC_Calc
scoreboard players operation #n MC_Calc /= #w MC_Calc
scoreboard players operation #n MC_Calc /= #d MC_Calc
scoreboard players operation #sx1 MC_Calc = #x1 MC_Calc
scoreboard players operation #sx2 MC_Calc = #x2 MC_Calc
scoreboard players operation #sy1 MC_Calc = #cy MC_Calc
scoreboard players operation #sy2 MC_Calc = #cy MC_Calc
execute if score #n MC_Calc matches 1.. run function mapcraft_editor:built_in/fill/slice_y
execute if score #n MC_Calc matches ..0 run function mapcraft_editor:built_in/fill/slice_x
scoreboard players add #done MC_Calc 1

# Slice bounds, clone destination and kill extents for the slice macro
execute store result storage mapcraft_editor:job cur.sx1 int 1 run scoreboard players get #sx1 MC_Calc
execute store result storage mapcraft_editor:job cur.sx2 int 1 run scoreboard players get #sx2 MC_Calc
execute store result storage mapcraft_editor:job cur.sy1 int 1 run scoreboard players get #sy1 MC_Calc
execute store result storage mapcraft_editor:job cur.sy2 int 1 run scoreboard players get #sy2 MC_Calc
execute store result storage mapcraft_editor:job cur.cx int 1 run scoreboard players get #cx MC_Calc
execute store result storage mapcraft_editor:job cur.cy int 1 run scoreboard players get #cy MC_Calc
execute store result storage mapcraft_editor:job cur.done int 1 run scoreboard players get #done MC_Calc
execute store result score #a MC_Calc run data get storage mapcraft_editor:job cur.tx
scoreboard players operation #a MC_Calc += #sx1 MC_Calc
execute store result storage mapcraft_editor:job cur.dx int 1 run scoreboard players get #a MC_Calc
execute store result score #a MC_Calc run data get storage mapcraft_editor:job cur.ty
scoreboard players operation #a MC_Calc += #sy1 MC_Calc
execute store result storage mapcraft_editor:job cur.dy int 1 run scoreboard players get #a MC_Calc
execute store result score #a MC_Calc run data get storage mapcraft_editor:job cur.tz
scoreboard players operation #a MC_Calc += #z1 MC_Calc
execute store result storage mapcraft_editor:job cur.dz int 1 run scoreboard players get #a MC_Calc
scoreboard players operation #a MC_Calc = #sx2 MC_Calc
scoreboard players operation #a MC_Calc -= #sx1 MC_Calc
execute store result storage mapcraft_editor:job cur.ex int 1 run scoreboard players get #a MC_Calc
scoreboard players operation #a MC_Calc = #sy2 MC_Calc
scoreboard players operation #a MC_Calc -= #sy1 MC_Calc
execute store result storage mapcraft_editor:job cur.ey int 1 run scoreboard players get #a MC_Calc
scoreboard players operation #a MC_Calc = #z2 MC_Calc
scoreboard players operation #a MC_Calc -= #z1 MC_Calc
execute store result storage mapcraft_editor:job cur.ez int 1 run scoreboard players get #a MC_Calc

# Progress: slices done / total (one bossbar: the job stepped last wins)
execute store result bossbar mapcraft_editor:progress max run data get storage mapcraft_editor:job cur.total
execute store result bossbar mapcraft_editor:progress value run scoreboard players get #done MC_Calc

function mapcraft_editor:built_in/fill/slice with storage mapcraft_editor:job cur
execute if score #cy MC_Calc > #y2 MC_Calc if data storage mapcraft_editor:job cur.boxes[1] run function mapcraft_editor:built_in/fill/next_box
$data modify storage mapcraft_editor:job jobs."$(id)" set from storage mapcraft_editor:job cur

# Done: drop the job and reset the bar, else back to the end of the queue
execute if score #cy MC_Calc > #y2 MC_Calc run bossbar set mapcraft_editor:progress value 0
$execute if score #cy MC_Calc > #y2 MC_Calc run data remove storage mapcraft_editor:job jobs."$(id)"
execute unless score #cy MC_Calc > #y2 MC_Calc run data modify storage mapcraft_editor:job queue append from storage mapcraft_editor:job head
