execute unless entity @e[tag=t.ovbar] run say PASS:overlay_generation
execute if entity @e[tag=t.ovbar] run say FAIL:overlay_generation
kill @e[tag=t.ovbar]
