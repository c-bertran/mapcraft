execute unless entity @e[tag=mapcraft.cutscene.n77] unless data storage mapcraft:cutscene frames.c77 run say PASS:cutscene_end
execute if entity @e[tag=mapcraft.cutscene.n77] run say FAIL:cutscene_end
execute if data storage mapcraft:cutscene frames.c77 run say FAIL:cutscene_end
execute unless entity @e[tag=mapcraft.cutscene.part] run say PASS:cutscene_rig_removed
execute if entity @e[tag=mapcraft.cutscene.part] run say FAIL:cutscene_rig_removed
