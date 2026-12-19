function mapcraft:npc/conv/own
# the talk lost its anchor (reload, kill) or its NPC (hidden, out of its zone)
execute unless entity @e[type=minecraft:marker,tag=mapcraft.npc.anchor,tag=mapcraft.npc.mine] run return run function mapcraft:npc/conv/end_top
execute unless entity @e[type=minecraft:mannequin,tag=mapcraft.npc,tag=mapcraft.npc.mine] run return run function mapcraft:npc/conv/end_top
execute if entity @s[tag=mapcraft.npc.cine] run function mapcraft:npc/cine/tick
execute unless entity @s[tag=mapcraft.npc.cine] run function mapcraft:npc/conv/hold
execute if entity @s[tag=mapcraft.npc.talking,tag=!mapcraft.npc.reply] run function mapcraft:npc/conv/input
tag @e[tag=mapcraft.npc.mine] add mapcraft.npc.seen
function mapcraft:npc/conv/disown
