data merge storage mapcraft_editor:brush {r:3,q:2}
execute if entity @s[tag=!DrawAir,tag=DrawAll,tag=!DrawBlock] run function mapcraft_editor:built_in/paintbrush/brush/cube/all with storage mapcraft_editor:brush
execute if entity @s[tag=DrawAir,tag=!DrawAll,tag=!DrawBlock] run function mapcraft_editor:built_in/paintbrush/brush/cube/air with storage mapcraft_editor:brush
execute if entity @s[tag=!DrawAir,tag=!DrawAll,tag=DrawBlock] run function mapcraft_editor:built_in/paintbrush/brush/cube/block with storage mapcraft_editor:brush
