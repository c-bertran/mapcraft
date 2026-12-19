# A player head filled from this player (a loot context with "this") gives the name; the double resolves the skin from it
summon minecraft:item_display ~ ~ ~ {Tags:["mapcraft.npc.conv","mapcraft.npc.head","mapcraft.npc.mine"]}
item replace entity @e[type=minecraft:item_display,tag=mapcraft.npc.head,tag=mapcraft.npc.mine,limit=1] contents with minecraft:player_head
item modify entity @e[type=minecraft:item_display,tag=mapcraft.npc.head,tag=mapcraft.npc.mine,limit=1] contents {type:"minecraft:fill_player_head",entity:"this"}
data remove storage mapcraft:npc skin
data modify storage mapcraft:npc skin.name set from entity @e[type=minecraft:item_display,tag=mapcraft.npc.head,tag=mapcraft.npc.mine,limit=1] item.components."minecraft:profile".name
execute if data storage mapcraft:npc skin.name run function mapcraft:npc/cine/profile with storage mapcraft:npc skin
kill @e[type=minecraft:item_display,tag=mapcraft.npc.head,tag=mapcraft.npc.mine]
