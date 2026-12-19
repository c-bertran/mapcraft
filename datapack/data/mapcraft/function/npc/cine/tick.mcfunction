execute if entity @s[tag=mapcraft.npc.drift] run function mapcraft:npc/cine/drift
# the two actors face each other (after the NPC's own look at the nearest player)
execute as @e[type=minecraft:mannequin,tag=mapcraft.npc,tag=mapcraft.npc.mine,limit=1] at @s anchored eyes run rotate @s facing entity @e[type=minecraft:mannequin,tag=mapcraft.npc.double,tag=mapcraft.npc.mine,limit=1] eyes
execute as @e[type=minecraft:mannequin,tag=mapcraft.npc.double,tag=mapcraft.npc.mine,limit=1] at @s anchored eyes run rotate @s facing entity @e[type=minecraft:mannequin,tag=mapcraft.npc,tag=mapcraft.npc.mine,limit=1] eyes
spectate @e[type=minecraft:item_display,tag=mapcraft.npc.cam,tag=mapcraft.npc.mine,limit=1] @s
execute if entity @s[tag=mapcraft.npc.reply] run function mapcraft:npc/cine/wait
