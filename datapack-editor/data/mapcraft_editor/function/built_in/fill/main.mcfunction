# Run as the player when the fill starts: turns the selection into a job for the sliced fill queue (fill/enqueue).
#	MC_FillType : 0 filled / 1 replaced / 2 shaped (MC_FillShape 0 curb 1 wall 2 wire, as sub-boxes) / 3 copied (interim unrotated clone) / 4 deleted_entity
#	MC_FillBlock : 0 everything / 1 just air / 2 just block
data modify storage mapcraft_editor:job new set value {kind:"fill"}
execute store result storage mapcraft_editor:job new.id int 1 run scoreboard players get @s MC_PlayerID

# Selection min / max
scoreboard players operation #a MC_Calc = @s MC_CursorX1
scoreboard players operation #a MC_Calc < @s MC_CursorX2
execute store result storage mapcraft_editor:job new.x1 int 1 run scoreboard players get #a MC_Calc
scoreboard players operation #a MC_Calc = @s MC_CursorX1
scoreboard players operation #a MC_Calc > @s MC_CursorX2
execute store result storage mapcraft_editor:job new.x2 int 1 run scoreboard players get #a MC_Calc
scoreboard players operation #a MC_Calc = @s MC_CursorY1
scoreboard players operation #a MC_Calc < @s MC_CursorY2
execute store result storage mapcraft_editor:job new.y1 int 1 run scoreboard players get #a MC_Calc
scoreboard players operation #a MC_Calc = @s MC_CursorY1
scoreboard players operation #a MC_Calc > @s MC_CursorY2
execute store result storage mapcraft_editor:job new.y2 int 1 run scoreboard players get #a MC_Calc
scoreboard players operation #a MC_Calc = @s MC_CursorZ1
scoreboard players operation #a MC_Calc < @s MC_CursorZ2
execute store result storage mapcraft_editor:job new.z1 int 1 run scoreboard players get #a MC_Calc
scoreboard players operation #a MC_Calc = @s MC_CursorZ1
scoreboard players operation #a MC_Calc > @s MC_CursorZ2
execute store result storage mapcraft_editor:job new.z2 int 1 run scoreboard players get #a MC_Calc

# Block ids (slot 7 = block to place, slot 8 = filter of replaced); the blocks written at y -63/-64 are put back to bedrock
execute positioned 0 -63 0 run function mapcraft_editor:built_in/player/get_block/main {slot:7}
execute positioned 0 -64 0 run function mapcraft_editor:built_in/player/get_block/main {slot:8}
execute positioned 0 -63 0 run setblock ~ ~ ~ minecraft:bedrock
execute positioned 0 -64 0 run setblock ~ ~ ~ minecraft:bedrock
data modify storage mapcraft_editor:job new.block set from storage mapcraft_editor:brush s7

# Mode
execute if score @s MC_FillType matches 0..2 if score @s MC_FillBlock matches 1 run data modify storage mapcraft_editor:job new.tail set value " keep"
execute if score @s MC_FillType matches 0..2 if score @s MC_FillBlock matches 2 run data modify storage mapcraft_editor:job new.tail set value " replace #mapcraft_editor:not_air"
execute if score @s MC_FillType matches 1 run data modify storage mapcraft_editor:job new.filter set from storage mapcraft_editor:brush s8
execute if score @s MC_FillType matches 1 run function mapcraft_editor:built_in/fill/set_filter with storage mapcraft_editor:job new
execute if score @s MC_FillType matches 3 run data modify storage mapcraft_editor:job new.kind set value "clone"
execute if score @s MC_FillType matches 3 if entity @s[tag=Cut] run data modify storage mapcraft_editor:job new.cm set value "move"
execute if score @s MC_FillType matches 3 run scoreboard players operation #a MC_Calc = @s MC_CopyX1
execute if score @s MC_FillType matches 3 run scoreboard players operation #a MC_Calc -= @s MC_CursorX1
execute if score @s MC_FillType matches 3 store result storage mapcraft_editor:job new.tx int 1 run scoreboard players get #a MC_Calc
execute if score @s MC_FillType matches 3 run scoreboard players operation #a MC_Calc = @s MC_CopyY1
execute if score @s MC_FillType matches 3 run scoreboard players operation #a MC_Calc -= @s MC_CursorY1
execute if score @s MC_FillType matches 3 store result storage mapcraft_editor:job new.ty int 1 run scoreboard players get #a MC_Calc
execute if score @s MC_FillType matches 3 run scoreboard players operation #a MC_Calc = @s MC_CopyZ1
execute if score @s MC_FillType matches 3 run scoreboard players operation #a MC_Calc -= @s MC_CursorZ1
execute if score @s MC_FillType matches 3 store result storage mapcraft_editor:job new.tz int 1 run scoreboard players get #a MC_Calc
execute if score @s MC_FillType matches 2 unless score @s MC_FillShape matches 1..2 run function mapcraft_editor:built_in/fill/shape_curb with storage mapcraft_editor:job new
execute if score @s MC_FillType matches 2 if score @s MC_FillShape matches 1 run function mapcraft_editor:built_in/fill/shape_wall with storage mapcraft_editor:job new
execute if score @s MC_FillType matches 2 if score @s MC_FillShape matches 2 run function mapcraft_editor:built_in/fill/shape_wire with storage mapcraft_editor:job new
execute if score @s MC_FillType matches 4 run data modify storage mapcraft_editor:job new.kind set value "kill"

function mapcraft_editor:built_in/fill/enqueue

tag @s remove Cut
tag @s remove Fill
