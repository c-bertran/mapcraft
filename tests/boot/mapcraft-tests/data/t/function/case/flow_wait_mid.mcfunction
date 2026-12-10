# 11 ticks after a started, 8 after b: a resumed, b still waits
execute if score @e[tag=t_fla,limit=1] MC_Calc matches 0.. unless score @e[tag=t_flb,limit=1] MC_Calc matches 0.. if entity @e[tag=t_flb,tag=mc.w.4.2] unless entity @e[tag=t_fla,tag=mc.w.4.2] run say PASS:flow_wait_pending
execute unless score @e[tag=t_fla,limit=1] MC_Calc matches 0.. run say FAIL:flow_wait_pending
execute if score @e[tag=t_flb,limit=1] MC_Calc matches 0.. run say FAIL:flow_wait_pending
