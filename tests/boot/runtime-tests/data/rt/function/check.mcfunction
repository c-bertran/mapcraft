execute if entity @e[tag=rt.probe] run say FAIL:runtime_guard
execute unless entity @e[tag=rt.probe] run say PASS:runtime_guard
forceload remove all
say RUNTIME:DONE
