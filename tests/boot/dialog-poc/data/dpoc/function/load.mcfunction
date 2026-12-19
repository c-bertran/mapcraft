scoreboard objectives add dpoc trigger
scoreboard objectives add dpoc_v dummy
execute unless score #mode dpoc_v matches 1.. run scoreboard players set #mode dpoc_v 4
scoreboard players set #m1 dpoc_v -1
scoreboard players set #c15 dpoc_v 15
advancement revoke @a only dpoc:click
advancement revoke @a only dpoc:hit
