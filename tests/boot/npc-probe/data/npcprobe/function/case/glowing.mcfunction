data merge entity @e[tag=npcprobe.n1,limit=1] {Glowing:1b}
execute if data entity @e[tag=npcprobe.n1,limit=1] {Glowing:1b} run say PASS:glowing
execute unless data entity @e[tag=npcprobe.n1,limit=1] {Glowing:1b} run say FAIL:glowing
team add npcprobe.red
team modify npcprobe.red color red
team join npcprobe.red @e[tag=npcprobe.n1,limit=1]
execute if entity @e[tag=npcprobe.n1,team=npcprobe.red] run say PASS:glowing_team
execute unless entity @e[tag=npcprobe.n1,team=npcprobe.red] run say FAIL:glowing_team
