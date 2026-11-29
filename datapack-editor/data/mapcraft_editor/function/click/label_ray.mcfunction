# From the clicker's eyes, 0.2 block steps (#ray of them): tags the first overlay label interaction on the line of sight mapcraft.ovhit.
# The two dx=0 boxes, one block apart, only both meet an entity whose hitbox holds the ray point.
scoreboard players remove #ray mapcraft.state 1
execute as @e[type=interaction,tag=mapcraft.ovclick,dx=0,dy=0,dz=0] positioned ~-1 ~-1 ~-1 if entity @s[dx=0,dy=0,dz=0] run tag @s add mapcraft.ovhit
execute if entity @e[type=interaction,tag=mapcraft.ovhit] run return 1
execute if score #ray mapcraft.state matches 1.. positioned ^ ^ ^0.2 run function mapcraft_editor:click/label_ray
