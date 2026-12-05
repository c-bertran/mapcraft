# From tick 3 the item_display actor 4 shows the item model its face key set, and the partial merge kept its item id
execute if entity @e[tag=mapcraft.cutscene.actor,scores={MC_CutsceneNum=77,MC_CutsceneActor=4},nbt={item:{id:"minecraft:paper",components:{"minecraft:item_model":"mapcraft:test/face_open"}}}] run say PASS:cutscene_face
execute unless entity @e[tag=mapcraft.cutscene.actor,scores={MC_CutsceneNum=77,MC_CutsceneActor=4},nbt={item:{id:"minecraft:paper",components:{"minecraft:item_model":"mapcraft:test/face_open"}}}] run say FAIL:cutscene_face
