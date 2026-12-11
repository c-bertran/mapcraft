execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 3 \"set\"","color":"light_purple"},{"text":" › n2 flag.set","color":"gray"}]
scoreboard players add #f_a MC_Flag 3
function #mapcraft-data:on/flag/f_a
function mapcraft-data:flow/3/n3
