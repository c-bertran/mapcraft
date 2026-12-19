spectate
execute if entity @s[tag=mapcraft.npc.gm.survival] run gamemode survival @s
execute if entity @s[tag=mapcraft.npc.gm.creative] run gamemode creative @s
execute if entity @s[tag=mapcraft.npc.gm.adventure] run gamemode adventure @s
tag @s remove mapcraft.npc.gm.survival
tag @s remove mapcraft.npc.gm.creative
tag @s remove mapcraft.npc.gm.adventure
execute at @e[type=minecraft:marker,tag=mapcraft.npc.anchor,tag=mapcraft.npc.mine,limit=1] run tp @s ~ ~ ~
execute at @s anchored eyes run rotate @s facing entity @e[type=minecraft:mannequin,tag=mapcraft.npc,tag=mapcraft.npc.mine,limit=1] eyes
data merge entity @e[type=minecraft:mannequin,tag=mapcraft.npc,tag=mapcraft.npc.mine,limit=1] {CustomNameVisible:1b}
tag @s remove mapcraft.npc.cine
tag @s remove mapcraft.npc.drift
tag @e[tag=mapcraft.npc.L] remove mapcraft.npc.L
tag @e[tag=mapcraft.npc.S] remove mapcraft.npc.S
