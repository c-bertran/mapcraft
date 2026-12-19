fill -8 -62 -8 28 -42 8 air
setblock 0 -64 0 stone
setblock 0 -63 0 dirt
setblock 0 -50 0 glass
setblock 1 -50 0 glass
setblock 3 -50 0 glass
setblock 2 -48 2 glass
summon marker 0 -50 0 {Tags:["t_brush","DrawBlock"]}
execute as @e[tag=t_brush] at @s run function mapcraft-editor:built_in/paintbrush/brush/diamond/5/main
kill @e[tag=t_brush]
setblock 20 -50 0 dirt
setblock 21 -50 0 dirt
setblock 23 -50 0 glass
setblock 22 -48 2 glass
execute if blocks -3 -53 -3 3 -47 3 17 -53 -3 all run say PASS:brush_diamond_5_block
execute unless blocks -3 -53 -3 3 -47 3 17 -53 -3 all run say FAIL:brush_diamond_5_block
