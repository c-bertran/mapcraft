# A datapack jukebox_song (sound named inline, not in the sound_event registry) loads, and a disc item pointing at it can be created
summon minecraft:item 10.5 -59 10.5 {Tags:["t_disc"],Item:{id:"minecraft:music_disc_13",count:1,components:{"minecraft:jukebox_playable":"t:disc"}}}
execute if data entity @e[tag=t_disc,limit=1] Item.components."minecraft:jukebox_playable" run say PASS:jukebox_song
execute unless data entity @e[tag=t_disc,limit=1] Item.components."minecraft:jukebox_playable" run say FAIL:jukebox_song
kill @e[tag=t_disc]
