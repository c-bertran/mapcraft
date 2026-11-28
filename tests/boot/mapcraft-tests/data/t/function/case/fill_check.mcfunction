execute if block 40 105 220 dirt if block 0 100 20 dirt if blocks 0 100 20 40 105 120 100 100 20 all if blocks 0 100 121 40 105 220 100 100 121 all run say PASS:fill_big
execute unless blocks 0 100 20 40 105 120 100 100 20 all run say FAIL:fill_big
execute unless blocks 0 100 121 40 105 220 100 100 121 all run say FAIL:fill_big
execute if block 50 100 20 dirt if block 54 101 24 cobblestone if blocks 50 100 20 54 102 24 60 100 20 all run say PASS:fill_replace
execute unless blocks 50 100 20 54 102 24 60 100 20 all run say FAIL:fill_replace
execute if block 70 101 20 dirt if block 74 100 24 stone if blocks 70 100 20 74 101 24 80 100 20 all run say PASS:fill_air_only
execute unless blocks 70 100 20 74 101 24 80 100 20 all run say FAIL:fill_air_only
execute if block 92 100 22 stone if block 92 103 22 stone if block 91 101 21 stone if block 90 100 20 dirt if block 94 103 24 dirt if block 92 103 20 dirt if blocks 90 100 20 94 103 20 100 110 40 all if blocks 90 100 20 90 103 24 100 110 40 all run say PASS:fill_shaped
execute unless block 92 100 22 stone run say FAIL:fill_shaped
execute unless block 90 100 22 dirt run say FAIL:fill_shaped
