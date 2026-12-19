scoreboard players add #idle dpoc_v 1
# wheel (no effect in spectator)
execute store result score #slot dpoc_v run data get entity @s SelectedItemSlot
execute unless score #slot dpoc_v = #last dpoc_v run function dpoc:w/scroll
# Z / S (forward / backward), on press only
execute if predicate dpoc:fw unless entity @s[tag=dpoc.fw] run function dpoc:h/up
execute if predicate dpoc:bw unless entity @s[tag=dpoc.bw] run function dpoc:h/down
tag @s remove dpoc.fw
tag @s remove dpoc.bw
execute if predicate dpoc:fw run tag @s add dpoc.fw
execute if predicate dpoc:bw run tag @s add dpoc.bw
# F swaps the hands: the witness left the offhand (no witness in spectator mode A)
execute unless score #mode dpoc_v matches 5 unless items entity @s weapon.offhand minecraft:paper[custom_data~{dpoc:1b}] run function dpoc:h/f
# sneak / jump
execute if predicate dpoc:sneak unless entity @s[tag=dpoc.sneak] run function dpoc:w/confirm
execute if predicate dpoc:jump unless entity @s[tag=dpoc.jump] run function dpoc:w/confirm
tag @s remove dpoc.sneak
tag @s remove dpoc.jump
execute if predicate dpoc:sneak run tag @s add dpoc.sneak
execute if predicate dpoc:jump run tag @s add dpoc.jump
# controls only when the player seems lost
execute if score #idle dpoc_v matches 60.. unless score #mode dpoc_v matches 5 run title @s actionbar {text:"Molette ou Z/S : choisir · F, clic, espace ou sneak : valider",color:"gray"}
execute if score #idle dpoc_v matches 60.. if score #mode dpoc_v matches 5 run title @s actionbar {text:"Z/S : choisir · Espace : valider",color:"gray"}
