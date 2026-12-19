execute if entity @s[tag=!DrawAir,tag=DrawAll,tag=!DrawBlock] run function mapcraft-editor:built_in/paintbrush/brush/diamond/7/all with storage mapcraft-editor:brush
execute if entity @s[tag=DrawAir,tag=!DrawAll,tag=!DrawBlock] run function mapcraft-editor:built_in/paintbrush/brush/diamond/7/air with storage mapcraft-editor:brush
execute if entity @s[tag=!DrawAir,tag=!DrawAll,tag=DrawBlock] run function mapcraft-editor:built_in/paintbrush/brush/diamond/7/block with storage mapcraft-editor:brush
