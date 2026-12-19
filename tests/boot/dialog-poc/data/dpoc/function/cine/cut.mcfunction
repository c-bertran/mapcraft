# A cut: evaluate the shot (walls, line of sight), jump there; next tick the camera slowly pushes in (towards the speaker, the clear side)
scoreboard players operation #shotof dpoc_v = #phase dpoc_v
function dpoc:cam/eval
# the speaker towards a third: turn 15° to the camera's side (none in point of view)
scoreboard players operation #r dpoc_v = #lat dpoc_v
scoreboard players operation #r dpoc_v *= #c15 dpoc_v
execute if score #q dpoc_v matches 3.. run scoreboard players set #r dpoc_v 0
execute store result storage dpoc:cam p.r int 1 run scoreboard players get #r dpoc_v
data merge entity @e[type=minecraft:item_display,tag=dpoc.cam,limit=1] {teleport_duration:0}
function dpoc:cine/place with storage dpoc:cam p
scoreboard players set #drift dpoc_v 1
title @s actionbar [{text:"[dpoc cam] ",color:"dark_gray"},{score:{name:"#q",objective:"dpoc_v"},color:"gray"},{text:" (1 épaule, 2 épaule haute, 3 subjectif, 4 rien de libre) · côté ",color:"dark_gray"},{score:{name:"#side",objective:"dpoc_v"},color:"gray"}]
