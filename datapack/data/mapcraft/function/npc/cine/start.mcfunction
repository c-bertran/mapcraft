# Cinematic talk: a double (the player's skin and gear) takes the player's place, who watches through a camera in spectator
tag @s add mapcraft.npc.cine
tag @s[gamemode=survival] add mapcraft.npc.gm.survival
tag @s[gamemode=creative] add mapcraft.npc.gm.creative
tag @s[gamemode=adventure] add mapcraft.npc.gm.adventure
execute rotated ~ 0 run summon minecraft:mannequin ~ ~ ~ {Tags:["mapcraft.npc.conv","mapcraft.npc.double","mapcraft.npc.mine","mapcraft.npc.new"],immovable:1b,hide_description:1b,Invulnerable:1b,Silent:1b}
function mapcraft:npc/cine/skin
item replace entity @e[type=minecraft:mannequin,tag=mapcraft.npc.double,tag=mapcraft.npc.mine,limit=1] armor.head from entity @s armor.head
item replace entity @e[type=minecraft:mannequin,tag=mapcraft.npc.double,tag=mapcraft.npc.mine,limit=1] armor.chest from entity @s armor.chest
item replace entity @e[type=minecraft:mannequin,tag=mapcraft.npc.double,tag=mapcraft.npc.mine,limit=1] armor.legs from entity @s armor.legs
item replace entity @e[type=minecraft:mannequin,tag=mapcraft.npc.double,tag=mapcraft.npc.mine,limit=1] armor.feet from entity @s armor.feet
item replace entity @e[type=minecraft:mannequin,tag=mapcraft.npc.double,tag=mapcraft.npc.mine,limit=1] weapon.mainhand from entity @s weapon.mainhand
item replace entity @e[type=minecraft:mannequin,tag=mapcraft.npc.double,tag=mapcraft.npc.mine,limit=1] weapon.offhand from entity @s weapon.offhand
summon minecraft:item_display ~ ~ ~ {Tags:["mapcraft.npc.conv","mapcraft.npc.cam","mapcraft.npc.mine","mapcraft.npc.new"],teleport_duration:0}
summon minecraft:marker ~ ~ ~ {Tags:["mapcraft.npc.conv","mapcraft.npc.probe","mapcraft.npc.mine","mapcraft.npc.new"]}
# the name tag would float in every shot
data merge entity @e[type=minecraft:mannequin,tag=mapcraft.npc,tag=mapcraft.npc.mine,limit=1] {CustomNameVisible:0b}
function mapcraft:npc/cam/side
gamemode spectator @s
