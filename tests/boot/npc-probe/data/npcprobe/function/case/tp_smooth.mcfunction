data merge entity @e[tag=npcprobe.n1,limit=1] {teleport_duration:3}
execute if data entity @e[tag=npcprobe.n1,limit=1] teleport_duration run say PASS:tp_smooth
execute unless data entity @e[tag=npcprobe.n1,limit=1] teleport_duration run say FAIL:tp_smooth
