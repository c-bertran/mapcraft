execute unless data storage dpoc:t c[0] run return 0
# a choice that ends the talk (n:0) is styled apart
execute store result score #cn dpoc_v run data get storage dpoc:t c[0].n
execute if score #cn dpoc_v matches 0 if score #i dpoc_v = #sel dpoc_v run function dpoc:h/end_on with storage dpoc:t c[0]
execute if score #cn dpoc_v matches 0 unless score #i dpoc_v = #sel dpoc_v run function dpoc:h/end_off with storage dpoc:t c[0]
execute unless score #cn dpoc_v matches 0 if score #i dpoc_v = #sel dpoc_v run function dpoc:h/on with storage dpoc:t c[0]
execute unless score #cn dpoc_v matches 0 unless score #i dpoc_v = #sel dpoc_v run function dpoc:h/off with storage dpoc:t c[0]
data remove storage dpoc:t c[0]
scoreboard players add #i dpoc_v 1
function dpoc:h/item
