kill @e[tag=t_tp]
summon marker 2 80 3 {Tags:["t_tp"]}
scoreboard players set @e[tag=t_tp] MC_PlayerX 5
scoreboard players set @e[tag=t_tp] MC_PlayerY 70
scoreboard players set @e[tag=t_tp] MC_PlayerZ 7
scoreboard players set @e[tag=t_tp] MC_PlayerRx 135
scoreboard players set @e[tag=t_tp] MC_PlayerRy 20
execute as @e[tag=t_tp] run function mapcraft:built_in/instant_tp/main
execute positioned 5 70 7 if entity @e[tag=t_tp,distance=..0.001,y_rotation=135,x_rotation=20] run say PASS:instant_tp
execute positioned 5 70 7 unless entity @e[tag=t_tp,distance=..0.001,y_rotation=135,x_rotation=20] run say FAIL:instant_tp
kill @e[tag=t_tp]
