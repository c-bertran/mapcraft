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
execute unless score #init7 MC_Flow matches 0 run scoreboard players set #off7 MC_Flow 0
scoreboard players set #init7 MC_Flow 0
execute unless score #init8 MC_Flow matches 0 run scoreboard players set #off8 MC_Flow 0
scoreboard players set #init8 MC_Flow 0
execute unless score #init9 MC_Flow matches 0 run scoreboard players set #off9 MC_Flow 0
scoreboard players set #init9 MC_Flow 0
execute unless score #init10 MC_Flow matches 0 run scoreboard players set #off10 MC_Flow 0
scoreboard players set #init10 MC_Flow 0
execute unless score #init11 MC_Flow matches 0 run scoreboard players set #off11 MC_Flow 0
scoreboard players set #init11 MC_Flow 0
execute unless score #init12 MC_Flow matches 0 run scoreboard players set #off12 MC_Flow 0
scoreboard players set #init12 MC_Flow 0
execute unless score #init13 MC_Flow matches 0 run scoreboard players set #off13 MC_Flow 0
scoreboard players set #init13 MC_Flow 0
execute unless score #init14 MC_Flow matches 0 run scoreboard players set #off14 MC_Flow 0
scoreboard players set #init14 MC_Flow 0
execute unless score #init15 MC_Flow matches 0 run scoreboard players set #off15 MC_Flow 0
scoreboard players set #init15 MC_Flow 0
execute as @a run function mapcraft-data:flow/init
function #mapcraft-data:on/load
