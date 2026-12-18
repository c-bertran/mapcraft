# Reward of the advancement npc/click, as the player who right-clicked an NPC.
# Revoke first: a reward that fails once would leave the advancement granted and the click dead.
advancement revoke @s only mapcraft:npc/click
tag @s add mapcraft.npc.clicker
execute as @e[type=minecraft:interaction,tag=mapcraft.npc.click] if data entity @s interaction run function mapcraft:npc/click_one
tag @s remove mapcraft.npc.clicker
