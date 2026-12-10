scoreboard objectives add mcf.f_p dummy
scoreboard objectives add mc.w.4.2 dummy
execute unless score #f_a MC_Flag = #f_a MC_Flag run scoreboard players set #f_a MC_Flag 0
execute as @a run function mapcraft-data:flow/init
function #mapcraft-data:on/load
