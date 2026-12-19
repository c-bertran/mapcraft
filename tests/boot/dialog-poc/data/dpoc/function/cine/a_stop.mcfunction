spectate
execute if entity @s[tag=dpoc.gm.survival] run gamemode survival @s
execute if entity @s[tag=dpoc.gm.creative] run gamemode creative @s
execute if entity @s[tag=dpoc.gm.adventure] run gamemode adventure @s
tag @s remove dpoc.gm.survival
tag @s remove dpoc.gm.creative
tag @s remove dpoc.gm.adventure
