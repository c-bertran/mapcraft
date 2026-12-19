data modify storage dpoc:w list set value ["",{text:"",color:"white"},"\n"]
data modify storage dpoc:w list[1].text set from storage dpoc:d text
data modify storage dpoc:t c set from storage dpoc:d choices
scoreboard players set #i dpoc_v 0
function dpoc:w/item
data modify entity @e[type=minecraft:text_display,tag=dpoc.bubble,limit=1] text set from storage dpoc:w list
