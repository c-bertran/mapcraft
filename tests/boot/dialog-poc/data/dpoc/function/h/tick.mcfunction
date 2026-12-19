# locked in place and looking at the NPC: any move snaps back, only the keys count
execute at @e[type=minecraft:marker,tag=dpoc.anchor,limit=1] unless entity @s[distance=..0.05] run tp @s ~ ~ ~
execute anchored eyes run rotate @s facing entity @e[tag=dpoc.npc,limit=1] eyes
function dpoc:h/input
