# As a click entity that has been clicked: was it by the player tagged mapcraft.npc.clicker? (on target = its last right-click)
scoreboard players set #hit MC_Npc 0
execute on target if entity @s[tag=mapcraft.npc.clicker] run scoreboard players set #hit MC_Npc 1
execute unless score #hit MC_Npc matches 1 run return 0
execute store result storage mapcraft:npc call.id int 1 run scoreboard players get @s MC_NpcId
execute on target at @s run function mapcraft:built_in/npc/talk with storage mapcraft:npc call
# only now: `on target` reads this field
data remove entity @s interaction
