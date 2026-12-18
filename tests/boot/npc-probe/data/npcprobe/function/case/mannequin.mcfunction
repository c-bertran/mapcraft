summon minecraft:mannequin 0 -60 0 {Tags:["npcprobe.t","npcprobe.n1"],profile:{name:"Notch"},CustomName:{text:"Notch NPC"},CustomNameVisible:1b,immovable:1b,hide_description:1b,pose:"crouching",main_hand:"left"}
summon minecraft:mannequin 3 -60 0 {Tags:["npcprobe.t","npcprobe.n2"],profile:{texture:"mapcraft-data:entity/npc/test"},description:{text:"desc"}}
summon minecraft:mannequin 6 -60 0 {Tags:["npcprobe.t","npcprobe.n3"],profile:"Notch"}
execute if entity @e[type=minecraft:mannequin,tag=npcprobe.n1] run say PASS:mannequin_summon
execute unless entity @e[type=minecraft:mannequin,tag=npcprobe.n1] run say FAIL:mannequin_summon
execute if data entity @e[tag=npcprobe.n1,limit=1] profile run say PASS:mannequin_profile_name
execute unless data entity @e[tag=npcprobe.n1,limit=1] profile run say FAIL:mannequin_profile_name
execute if data entity @e[tag=npcprobe.n2,limit=1] profile.texture run say PASS:mannequin_profile_texture
execute unless data entity @e[tag=npcprobe.n2,limit=1] profile.texture run say FAIL:mannequin_profile_texture
execute if data entity @e[tag=npcprobe.n3,limit=1] profile run say PASS:mannequin_profile_string
execute unless data entity @e[tag=npcprobe.n3,limit=1] profile run say FAIL:mannequin_profile_string
execute if data entity @e[tag=npcprobe.n1,limit=1] {immovable:1b} run say PASS:mannequin_immovable
execute unless data entity @e[tag=npcprobe.n1,limit=1] {immovable:1b} run say FAIL:mannequin_immovable
execute if data entity @e[tag=npcprobe.n1,limit=1] {pose:"crouching"} run say PASS:mannequin_pose
execute unless data entity @e[tag=npcprobe.n1,limit=1] {pose:"crouching"} run say FAIL:mannequin_pose
execute if data entity @e[tag=npcprobe.n1,limit=1] {hide_description:1b} run say PASS:mannequin_hide_description
execute unless data entity @e[tag=npcprobe.n1,limit=1] {hide_description:1b} run say FAIL:mannequin_hide_description
execute if data entity @e[tag=npcprobe.n2,limit=1] description run say PASS:mannequin_description
execute unless data entity @e[tag=npcprobe.n2,limit=1] description run say FAIL:mannequin_description
execute if data entity @e[tag=npcprobe.n1,limit=1] {CustomNameVisible:1b} run say PASS:mannequin_customname
execute unless data entity @e[tag=npcprobe.n1,limit=1] {CustomNameVisible:1b} run say FAIL:mannequin_customname
execute if data entity @e[tag=npcprobe.n1,limit=1] {main_hand:"left"} run say PASS:mannequin_main_hand
execute unless data entity @e[tag=npcprobe.n1,limit=1] {main_hand:"left"} run say FAIL:mannequin_main_hand
