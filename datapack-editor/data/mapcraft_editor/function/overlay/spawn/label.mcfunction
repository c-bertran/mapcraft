# Args: x y z text tag
$summon minecraft:text_display $(x) $(y) $(z) {Tags:["mapcraft.editor","mapcraft.overlay","$(tag)","mapcraft.ovnew"],billboard:"center",see_through:1b,text:{text:"$(text)"}}
function mapcraft_editor:overlay/spawn/done
