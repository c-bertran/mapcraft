# The player's reply: the reverse shot on the double for 2 s with the reply in the chat, then conv/go (cine/wait)
tag @s add mapcraft.npc.reply
scoreboard players set @s MC_NpcShot 45
scoreboard players set @s MC_NpcCam 3
function mapcraft:npc/cine/cut
tellraw @s {text:"\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n"}
function mapcraft:npc/conv/said
