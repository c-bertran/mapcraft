# NPC conversations, after the NPCs' own tick: each talking player, then the entities of conversations no player runs any more
execute as @a[tag=mapcraft.npc.talking] at @s run function mapcraft:npc/conv/tick
# orphans go under the world first, like in conv/end: no fall or particles on the ground
execute as @e[tag=mapcraft.npc.conv,tag=!mapcraft.npc.seen] at @s run tp @s ~ -1000 ~
execute if entity @e[tag=mapcraft.npc.conv,tag=!mapcraft.npc.seen,limit=1] run kill @e[tag=mapcraft.npc.conv,tag=!mapcraft.npc.seen]
tag @e[tag=mapcraft.npc.seen] remove mapcraft.npc.seen
