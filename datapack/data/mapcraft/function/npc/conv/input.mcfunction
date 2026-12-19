scoreboard players add @s MC_NpcIdle 1
# wheel (in spectator the slot never changes)
execute store result score #slot MC_Npc run data get entity @s SelectedItemSlot
execute unless score #slot MC_Npc = @s MC_NpcSlot run function mapcraft:npc/conv/scroll
# W / S, on press only
execute if predicate mapcraft:npc/forward unless entity @s[tag=mapcraft.npc.fw] run function mapcraft:npc/conv/up
execute if predicate mapcraft:npc/backward unless entity @s[tag=mapcraft.npc.bw] run function mapcraft:npc/conv/down
tag @s remove mapcraft.npc.fw
tag @s remove mapcraft.npc.bw
execute if predicate mapcraft:npc/forward run tag @s add mapcraft.npc.fw
execute if predicate mapcraft:npc/backward run tag @s add mapcraft.npc.bw
# confirm: F (the hands were swapped), jump, or sneak outside the cinematic (in spectator it detaches the camera)
scoreboard players set #go MC_Npc 0
execute if entity @s[tag=mapcraft.npc.f] unless items entity @s weapon.offhand minecraft:paper[custom_data~{mapcraft_npc:1b}] run function mapcraft:npc/conv/f
execute if predicate mapcraft:npc/sneak unless entity @s[tag=mapcraft.npc.sneak] unless entity @s[tag=mapcraft.npc.cine] run scoreboard players set #go MC_Npc 1
execute if predicate mapcraft:npc/jump unless entity @s[tag=mapcraft.npc.jump] run scoreboard players set #go MC_Npc 1
tag @s remove mapcraft.npc.sneak
tag @s remove mapcraft.npc.jump
execute if predicate mapcraft:npc/sneak run tag @s add mapcraft.npc.sneak
execute if predicate mapcraft:npc/jump run tag @s add mapcraft.npc.jump
execute if score #go MC_Npc matches 1 run function mapcraft:npc/conv/confirm
# the controls, only when the player seems lost
execute if score @s MC_NpcIdle matches 60.. if entity @s[tag=mapcraft.npc.talking,tag=!mapcraft.npc.cine] run title @s actionbar {translate:"MC.npc.controls",fallback:"Scroll or W/S: choose · F, click, jump or sneak: confirm",color:"gray"}
execute if score @s MC_NpcIdle matches 60.. if entity @s[tag=mapcraft.npc.talking,tag=mapcraft.npc.cine] run title @s actionbar {translate:"MC.npc.controls.cine",fallback:"W/S: choose · Jump: confirm",color:"gray"}
