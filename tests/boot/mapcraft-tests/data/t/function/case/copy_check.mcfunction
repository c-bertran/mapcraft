execute if block 300 100 0 oak_stairs[facing=east] run say PASS:copy_rotate_state
execute unless block 300 100 0 oak_stairs[facing=east] run say FAIL:copy_rotate_state
execute if block 297 101 35 gold_block run say PASS:copy_second_tile
execute unless block 297 101 35 gold_block run say FAIL:copy_second_tile
execute store success score #ok MC_Calc run place template mapcraft-editor:clip/p92/0_0_0 500 110 100
execute if score #ok MC_Calc matches 1 if block 400 110 100 stone if block 431 141 131 stone if block 500 141 131 stone run say PASS:copy_full_tile
execute unless score #ok MC_Calc matches 1 run say FAIL:copy_full_tile
execute unless block 431 141 131 stone run say FAIL:copy_full_tile
execute if block 301 100 40 emerald_block run say PASS:copy_large_player_id
execute unless block 301 100 40 emerald_block run say FAIL:copy_large_player_id
