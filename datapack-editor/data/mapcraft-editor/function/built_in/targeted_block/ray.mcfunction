execute positioned ^ ^ ^1 unless block ~ ~ ~ #mapcraft-editor:air run execute align xyz positioned ~0.5 ~0.5 ~0.5 run function mapcraft-editor:built_in/targeted_block/get_coordinates
execute positioned ^ ^ ^1 if block ~ ~ ~ #mapcraft-editor:air run function mapcraft-editor:built_in/targeted_block/ray
