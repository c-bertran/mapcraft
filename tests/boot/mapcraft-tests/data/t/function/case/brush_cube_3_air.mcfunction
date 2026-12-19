fill -8 -62 -8 28 -42 8 air
setblock 0 -64 0 stone
setblock 0 -63 0 dirt
setblock 0 -50 0 glass
setblock 1 -50 0 glass
setblock 2 -50 0 glass
setblock 1 -49 1 glass
summon marker 0 -50 0 {Tags:["t_brush","DrawAir"]}
execute as @e[tag=t_brush] at @s run function mapcraft-editor:built_in/paintbrush/brush/cube/3/main
kill @e[tag=t_brush]
setblock 20 -50 0 glass
setblock 21 -50 0 glass
setblock 22 -50 0 glass
setblock 21 -49 1 glass
setblock 19 -51 -1 stone
setblock 20 -51 -1 stone
setblock 21 -51 -1 stone
setblock 19 -51 0 stone
setblock 20 -51 0 stone
setblock 21 -51 0 stone
setblock 19 -51 1 stone
setblock 20 -51 1 stone
setblock 21 -51 1 stone
setblock 19 -50 -1 stone
setblock 20 -50 -1 stone
setblock 21 -50 -1 stone
setblock 19 -50 0 stone
setblock 19 -50 1 stone
setblock 20 -50 1 stone
setblock 21 -50 1 stone
setblock 19 -49 -1 stone
setblock 20 -49 -1 stone
setblock 21 -49 -1 stone
setblock 19 -49 0 stone
setblock 20 -49 0 stone
setblock 21 -49 0 stone
setblock 19 -49 1 stone
setblock 20 -49 1 stone
execute if blocks -2 -52 -2 2 -48 2 18 -52 -2 all run say PASS:brush_cube_3_air
execute unless blocks -2 -52 -2 2 -48 2 18 -52 -2 all run say FAIL:brush_cube_3_air
