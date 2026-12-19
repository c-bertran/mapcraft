advancement revoke @s only dpoc:click
execute as @e[type=minecraft:interaction,tag=dpoc.click] run data remove entity @s interaction
# while talking in a wheel mode, a right click confirms like a left click
execute if entity @s[tag=dpoc.talking] if score #mode dpoc_v matches 3.. run return run function dpoc:w/confirm
data remove storage dpoc:h said
function dpoc:line/1
