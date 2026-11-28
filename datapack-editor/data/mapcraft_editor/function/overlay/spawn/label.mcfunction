# Args: x y z text tag kind id. Clickable: a 1 x 0.5 interaction at the label opens element <id> of <kind> (trigger|cutscene) in the app, see click/overlay
$summon minecraft:text_display $(x) $(y) $(z) {Tags:["mapcraft.editor","mapcraft.overlay","$(tag)","mapcraft.ovnew"],billboard:"center",see_through:1b,text:{text:"$(text)"}}
$execute positioned $(x) $(y) $(z) run summon minecraft:interaction ~ ~-0.25 ~ {width:1f,height:0.5f,Tags:["mapcraft.editor","mapcraft.overlay","$(tag)","mapcraft.ovnew","mapcraft.ovclick","mapcraft.ovk.$(kind)"]}
$scoreboard players set @e[type=interaction,tag=mapcraft.ovnew] mapcraft.ovid $(id)
function mapcraft_editor:overlay/spawn/done
