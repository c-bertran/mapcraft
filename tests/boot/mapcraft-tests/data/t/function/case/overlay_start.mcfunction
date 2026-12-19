kill @e[tag=t.ovbar]
function mapcraft-editor:overlay/spawn/bar {x:3,y:70,z:3,sx:1,sy:1,sz:1,qx:0,qy:0,qz:0,qw:1,color:16777215,tag:"t.ovbar"}
execute if entity @e[tag=t.ovbar,tag=mapcraft.editor,tag=mapcraft.overlay,tag=!mapcraft.ovnew] store result score #t_n MC_Calc run scoreboard players get @e[tag=t.ovbar,limit=1] mapcraft.overlay
execute if score #t_n MC_Calc = #generation mapcraft.overlay run say PASS:overlay_spawn
execute unless score #t_n MC_Calc = #generation mapcraft.overlay run say FAIL:overlay_spawn
scoreboard players add #generation mapcraft.overlay 1
