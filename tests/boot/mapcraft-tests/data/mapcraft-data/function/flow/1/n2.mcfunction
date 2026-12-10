execute store success score #c1_2 MC_Flow if score #f_a MC_Flag matches 1
execute if score #c1_2 MC_Flow matches 1 run function mapcraft-data:flow/1/n3
execute if score #c1_2 MC_Flow matches 0 run function mapcraft-data:flow/1/n4
