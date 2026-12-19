# Macro (new or head): clone the region to the undo area of the buffer and keep the record; the record is dropped when nothing was cloned
$execute store success score #ok MC_Calc run clone from $(dim) $(x1) $(y1) $(z1) $(x2) $(y2) $(z2) to mapcraft-editor:buffer $(X0) $(y1) 1024
$execute if score #ok MC_Calc matches 1 run data modify storage mapcraft-editor:undo rec."$(id)" set value {dim:"$(dim)",x1:$(x1),y1:$(y1),z1:$(z1),x2:$(x2),y2:$(y2),z2:$(z2),X0:$(X0),X1:$(X1),Z1:$(Z1)}
$execute unless score #ok MC_Calc matches 1 run data remove storage mapcraft-editor:undo rec."$(id)"
