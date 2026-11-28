execute positioned ^ ^ ^1 unless block ~ ~ ~ #mapcraft_editor:air run execute align xyz positioned ~0.5 ~0.5 ~0.5 run function mapcraft_editor:built_in/targeted_block/get_coordinates
execute positioned ^ ^ ^1 if block ~ ~ ~ #mapcraft_editor:air run function mapcraft_editor:built_in/targeted_block/ray
