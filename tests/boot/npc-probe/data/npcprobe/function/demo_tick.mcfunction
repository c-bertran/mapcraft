# anchored eyes: rotate looks from the eyes, not the feet
execute as @e[type=minecraft:mannequin,tag=npcprobe.demo,tag=!npcprobe.walking] at @s anchored eyes if entity @p[distance=..4] run rotate @s facing entity @p eyes
execute as @e[type=minecraft:mannequin,tag=npcprobe.demo,limit=1] at @s run tp @e[type=minecraft:interaction,tag=npcprobe.click] ~ ~ ~
scoreboard players enable @a npcprobe.choice
execute as @a[scores={npcprobe.choice=1..}] run function npcprobe:demo_choice
