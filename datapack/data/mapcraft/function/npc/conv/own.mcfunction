# Tags mapcraft.npc.mine on this player's conversation entities (same MC_PlayerID) and on the NPC it talks to (MC_NpcTalk).
# Idempotent; the top-level callers (tick, clicks) end with conv/disown.
tag @e[tag=mapcraft.npc.mine] remove mapcraft.npc.mine
tag @a[tag=mapcraft.npc.me] remove mapcraft.npc.me
tag @s add mapcraft.npc.me
execute as @e[tag=mapcraft.npc.conv] if score @s MC_PlayerID = @a[tag=mapcraft.npc.me,limit=1] MC_PlayerID run tag @s add mapcraft.npc.mine
execute as @e[type=minecraft:mannequin,tag=mapcraft.npc] if score @s MC_NpcId = @a[tag=mapcraft.npc.me,limit=1] MC_NpcTalk run tag @s add mapcraft.npc.mine
