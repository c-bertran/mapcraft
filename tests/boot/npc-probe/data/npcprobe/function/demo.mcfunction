function npcprobe:demo_clear
# A click advancement stays granted if its reward failed once: reset both
advancement revoke @a only npcprobe:click/right
advancement revoke @a only npcprobe:click/left
scoreboard objectives add npcprobe.choice trigger
scoreboard objectives add npcprobe.walk dummy
team add npcprobe.glow
team modify npcprobe.glow color gold
# rotated ~ 0: 3 blocks ahead on the player's level, whatever the pitch
execute rotated ~ 0 positioned ^ ^ ^3 run summon minecraft:mannequin ~ ~ ~ {Tags:["npcprobe.demo","npcprobe.walking"],profile:{name:"Notch"},CustomName:{text:"Test NPC"},CustomNameVisible:1b,hide_description:1b,Glowing:1b}
# Not a passenger: a passenger sits above the head. The tick keeps it on the mannequin.
execute rotated ~ 0 positioned ^ ^ ^3 run summon minecraft:interaction ~ ~ ~ {width:0.8f,height:2.0f,response:1b,Tags:["npcprobe.demo","npcprobe.click"]}
team join npcprobe.glow @e[type=minecraft:mannequin,tag=npcprobe.demo]
execute as @e[type=minecraft:mannequin,tag=npcprobe.demo] at @s run rotate @s facing entity @p eyes
execute as @e[type=minecraft:mannequin,tag=npcprobe.demo] at @s run rotate @s ~90 0
scoreboard players set #n npcprobe.walk 0
schedule function npcprobe:demo_step 20t
