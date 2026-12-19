# A cut to the shot MC_NpcCam (1 on the NPC, 3 on the double): evaluated against the walls, then a jump (no interpolation);
# next tick the camera slowly pushes in, towards the speaker (the clear side)
scoreboard players set #side MC_Npc 1
execute if entity @s[tag=mapcraft.npc.left] run scoreboard players set #side MC_Npc -1
scoreboard players operation #shotof MC_Npc = @s MC_NpcCam
function mapcraft:npc/cam/eval
# the speaker towards a third: turn 15° to the camera's side (not in point of view)
scoreboard players operation #r MC_Npc = #lat MC_Npc
scoreboard players operation #r MC_Npc *= #c15 MC_Npc
execute if score #q MC_Npc matches 3.. run scoreboard players set #r MC_Npc 0
execute store result storage mapcraft:npc cam.p.r int 1 run scoreboard players get #r MC_Npc
data merge entity @e[type=minecraft:item_display,tag=mapcraft.npc.cam,tag=mapcraft.npc.mine,limit=1] {teleport_duration:0}
function mapcraft:npc/cine/place with storage mapcraft:npc cam.p
tag @s add mapcraft.npc.drift
