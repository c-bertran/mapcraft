# The first line of a talk: the player stays where it stood (anchor), then the cinematic camera or the frozen view
tag @s add mapcraft.npc.talking
scoreboard players set @s MC_NpcSaid 0
scoreboard players set @s MC_NpcPend -1
execute store result score @s MC_NpcSlot run data get entity @s SelectedItemSlot
summon minecraft:marker ~ ~ ~ {Tags:["mapcraft.npc.conv","mapcraft.npc.anchor","mapcraft.npc.mine","mapcraft.npc.new"]}
# keys already held when the talk starts are not presses
execute if predicate mapcraft:npc/forward run tag @s add mapcraft.npc.fw
execute if predicate mapcraft:npc/backward run tag @s add mapcraft.npc.bw
execute if predicate mapcraft:npc/sneak run tag @s add mapcraft.npc.sneak
execute if predicate mapcraft:npc/jump run tag @s add mapcraft.npc.jump
attribute @s minecraft:jump_strength modifier add mapcraft:npc -1 add_multiplied_total
execute if score #cine MC_Npc matches 1 run function mapcraft:npc/cine/start
execute unless score #cine MC_Npc matches 1 run function mapcraft:npc/conv/lock
scoreboard players operation @e[tag=mapcraft.npc.new] MC_PlayerID = @s MC_PlayerID
tag @e[tag=mapcraft.npc.new] remove mapcraft.npc.new
