# Run as the player (from copy/start) with the job in storage mapcraft_editor:copy new: back up the pasted region (source box rotated around the anchor), then start the job.
# shortcut: the source of a cut is not backed up, only the paste destination
data modify storage mapcraft_editor:undo new set value {k:"copy"}
data modify storage mapcraft_editor:undo new.dim set from storage mapcraft_editor:copy new.dim
data modify storage mapcraft_editor:undo new.id set from storage mapcraft_editor:copy new.id
data modify storage mapcraft_editor:undo new.slot set from storage mapcraft_editor:copy new.slot
data modify storage mapcraft_editor:undo new.p set from storage mapcraft_editor:copy new
execute store result score #r MC_Calc run data get storage mapcraft_editor:copy new.rot
execute store result score #ax MC_Calc run data get storage mapcraft_editor:copy new.ax
execute store result score #az MC_Calc run data get storage mapcraft_editor:copy new.az
execute store result score #px MC_Calc run data get storage mapcraft_editor:copy new.px
execute store result score #pz MC_Calc run data get storage mapcraft_editor:copy new.pz
execute store result score #rx MC_Calc run data get storage mapcraft_editor:copy new.x1
execute store result score #rz MC_Calc run data get storage mapcraft_editor:copy new.z1
scoreboard players operation #rx MC_Calc -= #ax MC_Calc
scoreboard players operation #rz MC_Calc -= #az MC_Calc
function mapcraft_editor:built_in/undo/rot
scoreboard players operation #ux1 MC_Calc = #rx MC_Calc
scoreboard players operation #uz1 MC_Calc = #rz MC_Calc
execute store result score #rx MC_Calc run data get storage mapcraft_editor:copy new.x2
execute store result score #rz MC_Calc run data get storage mapcraft_editor:copy new.z2
scoreboard players operation #rx MC_Calc -= #ax MC_Calc
scoreboard players operation #rz MC_Calc -= #az MC_Calc
function mapcraft_editor:built_in/undo/rot
scoreboard players operation #ux2 MC_Calc = #ux1 MC_Calc
scoreboard players operation #ux2 MC_Calc > #rx MC_Calc
scoreboard players operation #ux1 MC_Calc < #rx MC_Calc
scoreboard players operation #uz2 MC_Calc = #uz1 MC_Calc
scoreboard players operation #uz2 MC_Calc > #rz MC_Calc
scoreboard players operation #uz1 MC_Calc < #rz MC_Calc
scoreboard players operation #ux1 MC_Calc += #px MC_Calc
scoreboard players operation #ux2 MC_Calc += #px MC_Calc
scoreboard players operation #uz1 MC_Calc += #pz MC_Calc
scoreboard players operation #uz2 MC_Calc += #pz MC_Calc
execute store result storage mapcraft_editor:undo new.x1 int 1 run scoreboard players get #ux1 MC_Calc
execute store result storage mapcraft_editor:undo new.x2 int 1 run scoreboard players get #ux2 MC_Calc
execute store result storage mapcraft_editor:undo new.z1 int 1 run scoreboard players get #uz1 MC_Calc
execute store result storage mapcraft_editor:undo new.z2 int 1 run scoreboard players get #uz2 MC_Calc
# Y is not rotated: paste y + (y - anchor y)
execute store result score #a MC_Calc run data get storage mapcraft_editor:copy new.ay
execute store result score #uy1 MC_Calc run data get storage mapcraft_editor:copy new.y1
execute store result score #uy2 MC_Calc run data get storage mapcraft_editor:copy new.y2
execute store result score #b MC_Calc run data get storage mapcraft_editor:copy new.py
scoreboard players operation #uy1 MC_Calc -= #a MC_Calc
scoreboard players operation #uy2 MC_Calc -= #a MC_Calc
scoreboard players operation #uy1 MC_Calc += #b MC_Calc
scoreboard players operation #uy2 MC_Calc += #b MC_Calc
execute store result storage mapcraft_editor:undo new.y1 int 1 run scoreboard players get #uy1 MC_Calc
execute store result storage mapcraft_editor:undo new.y2 int 1 run scoreboard players get #uy2 MC_Calc
function mapcraft_editor:built_in/undo/begin
