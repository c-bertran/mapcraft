execute unless data storage dpoc:t c[0] run return 0
execute if score #i dpoc_v = #sel dpoc_v run function dpoc:w/on with storage dpoc:t c[0]
execute unless score #i dpoc_v = #sel dpoc_v run function dpoc:w/off with storage dpoc:t c[0]
data remove storage dpoc:t c[0]
scoreboard players add #i dpoc_v 1
function dpoc:w/item
