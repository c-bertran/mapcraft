# once per conversation: the double takes the player's place, then a camera
execute if entity @s[tag=dpoc.cine] run return 0
tag @s add dpoc.cine
execute rotated ~ 0 run summon minecraft:mannequin ~ ~ ~ {Tags:["dpoc","dpoc.double"],immovable:1b,hide_description:1b,Invulnerable:1b}
# the skin: a player head filled with this player's profile (textures included), copied onto the double
summon minecraft:item_display ~ -100 ~ {Tags:["dpoc","dpoc.head"]}
# 1) an item modifier run as the player; 2) if the head is still empty, the player's own loot (only drops a head while tagged)
item replace entity @e[type=minecraft:item_display,tag=dpoc.head,limit=1] contents with minecraft:player_head
item modify entity @e[type=minecraft:item_display,tag=dpoc.head,limit=1] contents {type:"minecraft:fill_player_head",entity:"this"}
tag @s add dpoc.headme
execute unless data entity @e[type=minecraft:item_display,tag=dpoc.head,limit=1] item.components."minecraft:profile" run loot replace entity @e[type=minecraft:item_display,tag=dpoc.head,limit=1] contents kill @s
tag @s remove dpoc.headme
tellraw @s ["",{text:"[dpoc debug] head: ",color:"dark_gray"},{nbt:"item",entity:"@e[type=minecraft:item_display,tag=dpoc.head,limit=1]",color:"dark_gray"}]
data remove storage dpoc:t skin
data modify storage dpoc:t skin.name set from entity @e[type=minecraft:item_display,tag=dpoc.head,limit=1] item.components."minecraft:profile".name
execute if data storage dpoc:t skin.name run function dpoc:cine/skin with storage dpoc:t skin
# the name tag would float in every shot
data merge entity @e[type=minecraft:mannequin,tag=dpoc.npc,limit=1] {CustomNameVisible:0b}
item replace entity @e[type=minecraft:mannequin,tag=dpoc.double,limit=1] armor.head from entity @s armor.head
item replace entity @e[type=minecraft:mannequin,tag=dpoc.double,limit=1] armor.chest from entity @s armor.chest
item replace entity @e[type=minecraft:mannequin,tag=dpoc.double,limit=1] armor.legs from entity @s armor.legs
item replace entity @e[type=minecraft:mannequin,tag=dpoc.double,limit=1] armor.feet from entity @s armor.feet
item replace entity @e[type=minecraft:mannequin,tag=dpoc.double,limit=1] weapon.mainhand from entity @s weapon.mainhand
item replace entity @e[type=minecraft:mannequin,tag=dpoc.double,limit=1] weapon.offhand from entity @s weapon.offhand
summon minecraft:item_display ~ ~ ~ {Tags:["dpoc","dpoc.cam"],teleport_duration:0}
summon minecraft:marker ~ ~ ~ {Tags:["dpoc","dpoc.probe"]}
function dpoc:cam/choose_side
execute if score #mode dpoc_v matches 5 run function dpoc:cine/a_start
execute if score #mode dpoc_v matches 6 run function dpoc:cine/b_start
function dpoc:cine/npc_shot
