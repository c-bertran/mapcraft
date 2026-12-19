# Sums the quality of both shots for #side (1 best, 4 unusable)
scoreboard players set #sum MC_Npc 0
scoreboard players set #shotof MC_Npc 1
function mapcraft:npc/cam/eval
scoreboard players operation #sum MC_Npc += #q MC_Npc
scoreboard players set #shotof MC_Npc 3
function mapcraft:npc/cam/eval
scoreboard players operation #sum MC_Npc += #q MC_Npc
