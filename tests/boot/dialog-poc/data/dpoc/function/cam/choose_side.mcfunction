# Once per conversation (180° rule): the side where both shots fit best, the right one on a tie
scoreboard players set #side dpoc_v 1
function dpoc:cam/score
scoreboard players operation #best dpoc_v = #sum dpoc_v
scoreboard players set #side dpoc_v -1
function dpoc:cam/score
execute unless score #sum dpoc_v < #best dpoc_v run scoreboard players set #side dpoc_v 1
