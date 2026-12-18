# As a click entity that has been clicked: was it by the player tagged mapcraft.npc.clicker? (on target = its last right-click)
execute store success score #hit MC_Npc on target if entity @s[tag=mapcraft.npc.clicker]
execute unless score #hit MC_Npc matches 1 run return 0
execute store result storage mapcraft:npc call.id int 1 run scoreboard players get @s MC_NpcId
data remove entity @s interaction
execute on target at @s run function mapcraft:built_in/npc/talk with storage mapcraft:npc call
