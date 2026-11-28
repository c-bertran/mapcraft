$execute if data storage mapcraft_editor:job cur{kind:"fill"} run fill $(sx1) $(sy1) $(z1) $(sx2) $(sy2) $(z2) $(block)$(tail)
$execute if data storage mapcraft_editor:job cur{kind:"clone"} run clone $(sx1) $(sy1) $(z1) $(sx2) $(sy2) $(z2) $(dx) $(dy) $(dz) replace $(cm)
$execute if data storage mapcraft_editor:job cur{kind:"kill"} run kill @e[type=!player,tag=!mapcraft.editor,tag=!Cursor,tag=!EntityEdition,x=$(sx1),y=$(sy1),z=$(z1),dx=$(ex),dy=$(ey),dz=$(ez)]
