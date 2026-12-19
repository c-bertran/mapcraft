execute unless data storage dpoc:t c[0] run return 0
# trigger value = next line + 1 (0 means "no click")
execute store result score #v dpoc_v run data get storage dpoc:t c[0].n
execute store result storage dpoc:t c[0].v int 1 run scoreboard players add #v dpoc_v 1
function dpoc:b/one with storage dpoc:t c[0]
data remove storage dpoc:t c[0]
function dpoc:b/loop
