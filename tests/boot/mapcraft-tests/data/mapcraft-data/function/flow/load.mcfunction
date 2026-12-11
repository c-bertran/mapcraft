scoreboard objectives add mcf.f_p dummy
scoreboard objectives add mc.w.4.2 dummy
execute unless score #init.f_a MC_Flag matches 0 run scoreboard players set #f_a MC_Flag 0
scoreboard players set #init.f_a MC_Flag 0
execute unless score #init1 MC_Flow matches 0 run scoreboard players set #off1 MC_Flow 0
scoreboard players set #init1 MC_Flow 0
execute unless score #init2 MC_Flow matches 0 run scoreboard players set #off2 MC_Flow 0
scoreboard players set #init2 MC_Flow 0
execute unless score #init3 MC_Flow matches 0 run scoreboard players set #off3 MC_Flow 0
scoreboard players set #init3 MC_Flow 0
execute unless score #init4 MC_Flow matches 0 run scoreboard players set #off4 MC_Flow 0
scoreboard players set #init4 MC_Flow 0
execute unless score #init5 MC_Flow matches 0 run scoreboard players set #off5 MC_Flow 0
scoreboard players set #init5 MC_Flow 0
execute unless score #init6 MC_Flow matches 0 run scoreboard players set #off6 MC_Flow 0
scoreboard players set #init6 MC_Flow 0
execute as @a run function mapcraft-data:flow/init
function #mapcraft-data:on/load
