execute if entity @s[tag=!DrawAir,tag=DrawAll,tag=!DrawBlock] run function mapcraft-editor:built_in/paintbrush/brush/diamond/3/all with storage mapcraft-editor:brush
execute if entity @s[tag=DrawAir,tag=!DrawAll,tag=!DrawBlock] run function mapcraft-editor:built_in/paintbrush/brush/diamond/3/air with storage mapcraft-editor:brush
execute if entity @s[tag=!DrawAir,tag=!DrawAll,tag=DrawBlock] run function mapcraft-editor:built_in/paintbrush/brush/diamond/3/block with storage mapcraft-editor:brush
