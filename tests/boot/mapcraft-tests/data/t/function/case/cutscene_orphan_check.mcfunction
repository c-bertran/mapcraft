execute unless entity @e[tag=t.cutscene.orphan] run say PASS:cutscene_actor_orphan
execute if entity @e[tag=t.cutscene.orphan] run say FAIL:cutscene_actor_orphan
kill @e[tag=t.cutscene.orphan]
