# Advancement 1 is a detector: its done function runs as the player who earned it (a marker stands in), flow 15 listens and counts
scoreboard players set #fl_adv_done MC_Calc 0
summon marker 0 70 0 {Tags:["t_adv"]}
execute as @e[tag=t_adv] at @s run function mapcraft-data:advancement/1/done
execute if score #fl_adv_done MC_Calc matches 1 run say PASS:adv_done
execute unless score #fl_adv_done MC_Calc matches 1 run say FAIL:adv_done
kill @e[tag=t_adv]
