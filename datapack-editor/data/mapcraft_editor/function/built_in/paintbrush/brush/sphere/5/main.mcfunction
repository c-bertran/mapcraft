execute if entity @s[tag=!DrawAir,tag=DrawAll,tag=!DrawBlock] run function mapcraft_editor:built_in/paintbrush/brush/sphere/5/all with storage mapcraft_editor:brush
execute if entity @s[tag=DrawAir,tag=!DrawAll,tag=!DrawBlock] run function mapcraft_editor:built_in/paintbrush/brush/sphere/5/air with storage mapcraft_editor:brush
execute if entity @s[tag=!DrawAir,tag=!DrawAll,tag=DrawBlock] run function mapcraft_editor:built_in/paintbrush/brush/sphere/5/block with storage mapcraft_editor:brush
