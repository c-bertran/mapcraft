execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 3 \"set\"","color":"light_purple"},{"text":" › n3 flag.set","color":"gray"}]
scoreboard players set @s mcf.f_p 7
function #mapcraft-data:on/flag/f_p
