execute if score #on MC_Trace matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 1 \"branch\"","color":"light_purple"},{"text":" › n2 flag.test","color":"gray"}]
execute store success score #c1_2 MC_Flow if score #f_a MC_Flag matches 1
execute if score #on MC_Trace matches 1 if score #c1_2 MC_Flow matches 1 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 1 \"branch\"","color":"light_purple"},{"text":" › n2 → ","color":"gray"},{"text":"yes","color":"green"}]
execute if score #on MC_Trace matches 1 if score #c1_2 MC_Flow matches 0 run tellraw @a [{"text":"[Mapcraft] ","color":"gold"},{"text":"flow 1 \"branch\"","color":"light_purple"},{"text":" › n2 → ","color":"gray"},{"text":"no","color":"red"}]
execute if score #c1_2 MC_Flow matches 1 run function mapcraft-data:flow/1/n3
execute if score #c1_2 MC_Flow matches 0 run function mapcraft-data:flow/1/n4
