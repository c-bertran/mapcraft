# A click swallowed by the player's own click box reaches the overlay label on the line of sight (marker stands in for the player, eyes = feet)
kill @e[tag=t_lbl]
kill @e[tag=t_ray]
function mapcraft_editor:overlay/spawn/label {x:5.5,y:71.0,z:10.5,text:"t",tag:"t_lbl",kind:"trigger",id:9}
summon marker 5.5 71.0 5.5 {Tags:["t_ray"],Rotation:[0f,0f]}
execute as @e[tag=t_ray] run function mapcraft_editor:click/own_hit
execute if entity @e[type=interaction,tag=t_lbl,tag=mapcraft.ovhit,scores={mapcraft.ovid=9}] run say PASS:label_ray_hit
execute unless entity @e[type=interaction,tag=t_lbl,tag=mapcraft.ovhit,scores={mapcraft.ovid=9}] run say FAIL:label_ray_hit
# Looking away: no label
tp @e[tag=t_ray] 5.5 71.0 5.5 180 0
execute as @e[tag=t_ray] run function mapcraft_editor:click/own_hit
execute if entity @e[type=interaction,tag=mapcraft.ovhit] run say FAIL:label_ray_miss
execute unless entity @e[type=interaction,tag=mapcraft.ovhit] run say PASS:label_ray_miss
# Beyond 8 blocks: no label
tp @e[tag=t_ray] 5.5 71.0 0.5 0 0
execute as @e[tag=t_ray] run function mapcraft_editor:click/own_hit
execute if entity @e[type=interaction,tag=mapcraft.ovhit] run say FAIL:label_ray_far
execute unless entity @e[type=interaction,tag=mapcraft.ovhit] run say PASS:label_ray_far
tag @e[type=interaction,tag=mapcraft.ovhit] remove mapcraft.ovhit
kill @e[tag=t_lbl]
kill @e[tag=t_ray]
