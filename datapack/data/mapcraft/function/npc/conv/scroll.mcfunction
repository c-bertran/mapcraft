scoreboard players operation #d MC_Npc = #slot MC_Npc
scoreboard players operation #d MC_Npc -= @s MC_NpcSlot
scoreboard players operation @s MC_NpcSlot = #slot MC_Npc
# slot 8 -> 0 is one step down, 0 -> 8 one step up
execute if score #d MC_Npc matches 5.. run scoreboard players remove #d MC_Npc 9
execute if score #d MC_Npc matches ..-5 run scoreboard players add #d MC_Npc 9
execute if score #d MC_Npc matches 1.. run function mapcraft:npc/conv/down
execute if score #d MC_Npc matches ..-1 run function mapcraft:npc/conv/up
