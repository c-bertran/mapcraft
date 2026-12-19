# Sums the quality of both shots for the current #side (1 best, 4 unusable)
scoreboard players set #sum dpoc_v 0
scoreboard players set #shotof dpoc_v 1
function dpoc:cam/eval
scoreboard players operation #sum dpoc_v += #q dpoc_v
scoreboard players set #shotof dpoc_v 3
function dpoc:cam/eval
scoreboard players operation #sum dpoc_v += #q dpoc_v
