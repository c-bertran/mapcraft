# Reward of the advancement npc/hit: a left click on an NPC confirms the selected choice of a talking player.
advancement revoke @s only mapcraft:npc/hit
execute as @e[type=minecraft:interaction,tag=mapcraft.npc.click] if data entity @s attack run data remove entity @s attack
execute if entity @s[tag=mapcraft.npc.talking] run function mapcraft:npc/conv/confirm_top
