# Place one tile: its offset from the anchor is rotated around the paste position (clockwise_90: (dx,dz) -> (-dz,dx))
function mapcraft_editor:built_in/copy/tile
execute store result score #dx MC_Calc run data get storage mapcraft_editor:copy head.mx
execute store result score #a MC_Calc run data get storage mapcraft_editor:copy head.ax
scoreboard players operation #dx MC_Calc -= #a MC_Calc
execute store result score #dy MC_Calc run data get storage mapcraft_editor:copy head.my
execute store result score #a MC_Calc run data get storage mapcraft_editor:copy head.ay
scoreboard players operation #dy MC_Calc -= #a MC_Calc
execute store result score #dz MC_Calc run data get storage mapcraft_editor:copy head.mz
execute store result score #a MC_Calc run data get storage mapcraft_editor:copy head.az
scoreboard players operation #dz MC_Calc -= #a MC_Calc
execute store result score #r MC_Calc run data get storage mapcraft_editor:copy head.rot
scoreboard players operation #rx MC_Calc = #dx MC_Calc
scoreboard players operation #rz MC_Calc = #dz MC_Calc
execute if score #r MC_Calc matches 1 run scoreboard players operation #rx MC_Calc = #dz MC_Calc
execute if score #r MC_Calc matches 1 run scoreboard players operation #rx MC_Calc *= -1 MC_Calc
execute if score #r MC_Calc matches 1 run scoreboard players operation #rz MC_Calc = #dx MC_Calc
execute if score #r MC_Calc matches 2 run scoreboard players operation #rx MC_Calc *= -1 MC_Calc
execute if score #r MC_Calc matches 2 run scoreboard players operation #rz MC_Calc *= -1 MC_Calc
execute if score #r MC_Calc matches 3 run scoreboard players operation #rx MC_Calc = #dz MC_Calc
execute if score #r MC_Calc matches 3 run scoreboard players operation #rz MC_Calc = #dx MC_Calc
execute if score #r MC_Calc matches 3 run scoreboard players operation #rz MC_Calc *= -1 MC_Calc
execute store result score #a MC_Calc run data get storage mapcraft_editor:copy head.px
scoreboard players operation #rx MC_Calc += #a MC_Calc
execute store result storage mapcraft_editor:copy head.qx int 1 run scoreboard players get #rx MC_Calc
execute store result score #a MC_Calc run data get storage mapcraft_editor:copy head.py
scoreboard players operation #dy MC_Calc += #a MC_Calc
execute store result storage mapcraft_editor:copy head.qy int 1 run scoreboard players get #dy MC_Calc
execute store result score #a MC_Calc run data get storage mapcraft_editor:copy head.pz
scoreboard players operation #rz MC_Calc += #a MC_Calc
execute store result storage mapcraft_editor:copy head.qz int 1 run scoreboard players get #rz MC_Calc
function mapcraft_editor:built_in/copy/place with storage mapcraft_editor:copy head
function mapcraft_editor:built_in/copy/next
execute if score #end MC_Calc matches 0 run return run data modify storage mapcraft_editor:copy queue append from storage mapcraft_editor:copy head
function mapcraft_editor:built_in/copy/finish with storage mapcraft_editor:copy head
