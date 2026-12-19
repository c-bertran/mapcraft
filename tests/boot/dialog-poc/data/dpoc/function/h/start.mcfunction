# once per conversation: anchor, offhand witness for F, mild zoom (lower speed narrows the FOV), no jump
execute if entity @s[tag=dpoc.locked] run return 0
tag @s add dpoc.locked
summon minecraft:marker ~ ~ ~ {Tags:["dpoc","dpoc.anchor"]}
summon minecraft:item_display ~ -100 ~ {Tags:["dpoc","dpoc.off"]}
item replace entity @e[type=minecraft:item_display,tag=dpoc.off,limit=1] contents from entity @s weapon.offhand
function dpoc:h/witness
attribute @s minecraft:movement_speed modifier add dpoc:freeze -0.5 add_multiplied_total
attribute @s minecraft:jump_strength modifier add dpoc:freeze -1 add_multiplied_total
scoreboard players set #idle dpoc_v 0
