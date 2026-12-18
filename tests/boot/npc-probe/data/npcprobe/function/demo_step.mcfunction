scoreboard players add #n npcprobe.walk 1
execute as @e[type=minecraft:mannequin,tag=npcprobe.demo] at @s run tp @s ^ ^ ^0.25
execute if score #n npcprobe.walk matches ..19 run schedule function npcprobe:demo_step 2t
execute if score #n npcprobe.walk matches 20.. run tag @e[type=minecraft:mannequin,tag=npcprobe.demo] remove npcprobe.walking
