# Stamp the current generation on the entity just summoned, then drop its temp tag
scoreboard players operation @e[tag=mapcraft.ovnew] mapcraft.overlay = #generation mapcraft.overlay
tag @e[tag=mapcraft.ovnew] remove mapcraft.ovnew
