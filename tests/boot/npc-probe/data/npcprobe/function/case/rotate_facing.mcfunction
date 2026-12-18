scoreboard objectives add npcprobe.s dummy
summon minecraft:marker 10 -60 0 {Tags:["npcprobe.t","npcprobe.target"]}
execute as @e[tag=npcprobe.n1,limit=1] at @s run rotate @s facing entity @e[tag=npcprobe.target,limit=1] eyes
execute store result score #yaw npcprobe.s run data get entity @e[tag=npcprobe.n1,limit=1] Rotation[0] 1
execute if score #yaw npcprobe.s matches -91..-89 run say PASS:rotate_facing
execute unless score #yaw npcprobe.s matches -91..-89 run say FAIL:rotate_facing
