summon minecraft:mannequin 0 -60 5 {Tags:["npcprobe.t","npcprobe.n4"],Passengers:[{id:"minecraft:interaction",width:0.8f,height:2.0f,response:1b,Tags:["npcprobe.t","npcprobe.click"]}]}
execute if data entity @e[type=minecraft:interaction,tag=npcprobe.click,limit=1] {response:1b,width:0.8f,height:2.0f} run say PASS:interaction_fields
execute unless data entity @e[type=minecraft:interaction,tag=npcprobe.click,limit=1] {response:1b,width:0.8f,height:2.0f} run say FAIL:interaction_fields
summon minecraft:interaction 0 -60 8 {width:0.6f,height:1.9f,response:1b,Tags:["npcprobe.t","npcprobe.i2"]}
execute unless entity @e[tag=npcprobe.n4,limit=1] on passengers run say FAIL:interaction_rides
ride @e[tag=npcprobe.i2,limit=1] mount @e[tag=npcprobe.n3,limit=1]
execute as @e[tag=npcprobe.n3,limit=1] on passengers if entity @s[tag=npcprobe.i2] run say PASS:interaction_ride_cmd

execute as @e[tag=npcprobe.n4,limit=1] on passengers if entity @s[type=minecraft:interaction] run say PASS:interaction_rides
execute as @e[tag=npcprobe.n4,limit=1] unless predicate {type:"minecraft:entity_properties",entity:"this",predicate:{"minecraft:entity_type":"minecraft:mannequin"}} run say FAIL:predicate_inline
execute as @e[tag=npcprobe.n4,limit=1] if predicate {type:"minecraft:entity_properties",entity:"this",predicate:{"minecraft:entity_type":"minecraft:mannequin"}} run say PASS:predicate_inline
execute unless entity @e[tag=npcprobe.n3,limit=1] on passengers run say FAIL:interaction_ride_cmd