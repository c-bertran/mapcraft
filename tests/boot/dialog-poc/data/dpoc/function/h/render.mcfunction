# blank lines push the old chat up: the talk always sits at the bottom
tellraw @s "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n"
execute if data storage dpoc:h said run function dpoc:h/said with storage dpoc:h
function dpoc:b/say with storage dpoc:d
data modify storage dpoc:w list set value [""]
data modify storage dpoc:t c set from storage dpoc:d choices
scoreboard players set #i dpoc_v 0
function dpoc:h/item
tellraw @s {nbt:"list",storage:"dpoc:w",interpret:true}
