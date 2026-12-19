title @s actionbar {text:"Molette : choisir · Clic sur le PNJ ou sneak : valider",color:"gray"}
execute store result score #slot dpoc_v run data get entity @s SelectedItemSlot
execute unless score #slot dpoc_v = #last dpoc_v run function dpoc:w/scroll
execute if predicate {type:"minecraft:entity_properties",entity:"this",predicate:{"minecraft:type_specific/player":{input:{sneak:true}}}} unless entity @s[tag=dpoc.sneak] run function dpoc:w/confirm
execute if predicate {type:"minecraft:entity_properties",entity:"this",predicate:{"minecraft:type_specific/player":{input:{sneak:true}}}} run return run tag @s add dpoc.sneak
tag @s remove dpoc.sneak
