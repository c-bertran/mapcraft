# Macro (head): clone the tile to the clipboard origin of the buffer, save it with a structure block (y 34) powered by a redstone block (y 35), remove both
$clone from $(dim) $(mx) $(my) $(mz) $(Mx) $(My) $(Mz) to mapcraft_editor:buffer $(X0) 0 0
$execute in mapcraft_editor:buffer run setblock $(X0) 34 0 minecraft:structure_block[mode=save]{mode:"SAVE",name:"mapcraft_editor:clip/p$(id)/$(i)_$(j)_$(k)",posX:0,posY:-34,posZ:0,sizeX:$(zx),sizeY:$(zy),sizeZ:$(zz),ignoreEntities:1b}
$execute in mapcraft_editor:buffer run setblock $(X0) 35 0 minecraft:redstone_block
$execute in mapcraft_editor:buffer run setblock $(X0) 35 0 minecraft:air
$execute in mapcraft_editor:buffer run setblock $(X0) 34 0 minecraft:air
