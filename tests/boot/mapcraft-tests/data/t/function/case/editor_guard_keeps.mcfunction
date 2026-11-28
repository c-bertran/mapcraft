execute if entity @e[tag=t.probe] run say PASS:editor_guard_keeps
execute unless entity @e[tag=t.probe] run say FAIL:editor_guard_keeps
kill @e[tag=t.probe]
forceload remove all
