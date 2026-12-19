# As the player: holding the cursor, the player's own click box swallows every click, so look for a label on the line of sight (8 blocks)
tag @e[type=interaction,tag=mapcraft.ovhit] remove mapcraft.ovhit
scoreboard players set #ray mapcraft.state 40
execute at @s anchored eyes positioned ^ ^ ^ run function mapcraft-editor:click/label_ray
