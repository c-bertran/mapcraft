# Run as the player: storage mapcraft-editor:undo arg = the one chunk of the player undo area used by brush dabs (a dab is at most 11 wide)
scoreboard players operation #a MC_Calc = @s MC_EditorSlot
scoreboard players set #c2k MC_Calc 2048
scoreboard players operation #a MC_Calc *= #c2k MC_Calc
execute store result storage mapcraft-editor:undo arg.X0 int 1 run scoreboard players get #a MC_Calc
scoreboard players add #a MC_Calc 15
execute store result storage mapcraft-editor:undo arg.X1 int 1 run scoreboard players get #a MC_Calc
data modify storage mapcraft-editor:undo arg.Z1 set value 1039
