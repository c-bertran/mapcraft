# as an overlay label interaction that was left-clicked: tell the app to open its element, as the attacker
tag @s add mapcraft.ovhit
execute on attacker run function mapcraft_editor:click/overlay_open
tag @s remove mapcraft.ovhit
data remove entity @s attack
