function dpoc:clear
execute rotated ~ 0 positioned ^ ^ ^3 run summon minecraft:mannequin ~ ~ ~ {Tags:["dpoc","dpoc.npc"],profile:{name:"Notch"},CustomName:{text:"Guardian"},CustomNameVisible:1b,hide_description:1b,immovable:1b,Invulnerable:1b}
execute rotated ~ 0 positioned ^ ^ ^3 run summon minecraft:interaction ~ ~ ~ {width:0.8f,height:2.0f,response:1b,Tags:["dpoc","dpoc.click"]}
function dpoc:help
