# as an overlay label interaction that was right-clicked: show the element dialog to the clicker
tag @s add mapcraft.ovhit
execute on target run function mapcraft_editor:click/overlay_dialog
tag @s remove mapcraft.ovhit
data remove entity @s interaction
