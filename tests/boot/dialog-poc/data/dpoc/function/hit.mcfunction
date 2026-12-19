# left click on the NPC: confirms the selected choice while talking
advancement revoke @s only dpoc:hit
execute as @e[type=minecraft:interaction,tag=dpoc.click] run data remove entity @s attack
execute if entity @s[tag=dpoc.talking] if score #mode dpoc_v matches 3.. run function dpoc:w/confirm
