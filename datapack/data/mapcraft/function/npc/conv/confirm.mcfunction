# The map line's pick sets MC_NpcPend (the choice code, 0 to close, -1 for none) and #real (1 for a choice the player says)
scoreboard players set @s MC_NpcIdle 0
execute store result storage mapcraft:npc v.n int 1 run scoreboard players get @s MC_NpcTalk
execute store result storage mapcraft:npc v.l int 1 run scoreboard players get @s MC_NpcLine
scoreboard players set #real MC_Npc 0
scoreboard players set @s MC_NpcPend -1
function mapcraft:built_in/npc/pick with storage mapcraft:npc v
execute if score @s MC_NpcPend matches ..-1 run return 0
playsound minecraft:ui.button.click master @s ~ ~ ~ 0.4 1.2
scoreboard players set @s MC_NpcSaid 0
execute if score #real MC_Npc matches 1 run scoreboard players operation @s MC_NpcSaid = @s MC_NpcPend
# cinematic: the reverse shot shows the player's reply before the next line
execute if entity @s[tag=mapcraft.npc.cine] if score #real MC_Npc matches 1 run return run function mapcraft:npc/cine/reply
function mapcraft:npc/conv/go
