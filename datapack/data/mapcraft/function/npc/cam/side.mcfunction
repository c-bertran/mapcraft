# Once per talk (the 180° rule): the side of the axis where both shots fit best, the double's right on a tie (tag mapcraft.npc.left otherwise)
scoreboard players set #side MC_Npc 1
function mapcraft:npc/cam/score
scoreboard players operation #best MC_Npc = #sum MC_Npc
scoreboard players set #side MC_Npc -1
function mapcraft:npc/cam/score
execute if score #sum MC_Npc < #best MC_Npc run tag @s add mapcraft.npc.left
