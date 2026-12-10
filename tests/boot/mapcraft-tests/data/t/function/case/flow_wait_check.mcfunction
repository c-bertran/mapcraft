# b resumed too, exactly 3 ticks after a: each waited its own 10 ticks
scoreboard players operation #fl_d MC_Calc = @e[tag=t_flb,limit=1] MC_Calc
scoreboard players operation #fl_d MC_Calc -= @e[tag=t_fla,limit=1] MC_Calc
execute if score #fl_d MC_Calc matches 3 unless entity @e[tag=t_fl,tag=mc.w.4.2] run say PASS:flow_wait_resumes
execute unless score #fl_d MC_Calc matches 3 run say FAIL:flow_wait_resumes
execute if entity @e[tag=t_fl,tag=mc.w.4.2] run say FAIL:flow_wait_resumes
kill @e[tag=t_fl]
