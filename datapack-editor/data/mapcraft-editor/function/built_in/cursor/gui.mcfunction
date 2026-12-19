execute if entity @s[tag=!Select,tag=!Draw,tag=!Zone,tag=!Cutscene] run function mapcraft-editor:built_in/gui/tab/home/main
execute if entity @s[tag=Select,tag=!Draw,tag=!Zone,tag=!Cutscene] run function mapcraft-editor:built_in/gui/tab/selection/main
execute if entity @s[tag=!Select,tag=Draw,tag=!Zone,tag=!Cutscene] run function mapcraft-editor:built_in/gui/tab/paintbrush/main
execute if entity @s[tag=Select,tag=!Draw,tag=Zone,tag=!Cutscene] run function mapcraft-editor:built_in/gui/tab/zone/main
execute if entity @s[tag=Select,tag=!Draw,tag=!Zone,tag=Cutscene] run function mapcraft-editor:built_in/gui/tab/cutscene/main
