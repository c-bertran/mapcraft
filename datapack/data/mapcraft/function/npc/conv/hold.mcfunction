# Any move snaps back to the anchor, the eyes stay on the NPC; only the keys count
execute at @e[type=minecraft:marker,tag=mapcraft.npc.anchor,tag=mapcraft.npc.mine,limit=1] unless entity @s[distance=..0.05] run tp @s ~ ~ ~
execute anchored eyes run rotate @s facing entity @e[type=minecraft:mannequin,tag=mapcraft.npc,tag=mapcraft.npc.mine,limit=1] eyes
