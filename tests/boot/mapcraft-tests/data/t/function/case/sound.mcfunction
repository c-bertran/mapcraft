# Sound channels without players: a marker carries the scores (its playsound lines fail, the rest runs). Map data: tests/boot/sound-fixture.ts
summon marker 10.5 -59 10.5 {Tags:["t_snd"]}
execute as @e[tag=t_snd] run function mapcraft:built_in/sound/join
# List 3 = m/a (2 ticks) then m/b (1 tick), no loop
execute as @e[tag=t_snd] run function mapcraft:sound/music/play {id:3}
execute if entity @e[tag=t_snd,scores={MC_SoundMusic=3,MC_SoundMusicStep=1,MC_SoundMusicEnd=2,MC_SoundMusicTime=0}] run say PASS:sound_music_play
execute unless entity @e[tag=t_snd,scores={MC_SoundMusic=3,MC_SoundMusicStep=1,MC_SoundMusicEnd=2,MC_SoundMusicTime=0}] run say FAIL:sound_music_play
execute as @e[tag=t_snd] run function mapcraft:built_in/sound/music/tick
execute as @e[tag=t_snd] run function mapcraft:built_in/sound/music/tick
execute if entity @e[tag=t_snd,scores={MC_SoundMusic=3,MC_SoundMusicStep=2,MC_SoundMusicEnd=1}] run say PASS:sound_music_next_track
execute unless entity @e[tag=t_snd,scores={MC_SoundMusic=3,MC_SoundMusicStep=2,MC_SoundMusicEnd=1}] run say FAIL:sound_music_next_track
execute as @e[tag=t_snd] run function mapcraft:built_in/sound/music/tick
execute if entity @e[tag=t_snd,scores={MC_SoundMusic=0}] run say PASS:sound_list_end
execute unless entity @e[tag=t_snd,scores={MC_SoundMusic=0}] run say FAIL:sound_list_end
# Queue: now when idle, at the end of the track otherwise
execute as @e[tag=t_snd] run function mapcraft:sound/music/queue {id:1}
execute as @e[tag=t_snd] run function mapcraft:sound/music/queue {id:3}
execute if entity @e[tag=t_snd,scores={MC_SoundMusic=1,MC_SoundMusicNext=3}] run say PASS:sound_queue
execute unless entity @e[tag=t_snd,scores={MC_SoundMusic=1,MC_SoundMusicNext=3}] run say FAIL:sound_queue
execute as @e[tag=t_snd] run function mapcraft:built_in/sound/music/tick
execute as @e[tag=t_snd] run function mapcraft:built_in/sound/music/tick
execute if entity @e[tag=t_snd,scores={MC_SoundMusic=3,MC_SoundMusicNext=0,MC_SoundMusicStep=1}] run say PASS:sound_queue_end
execute unless entity @e[tag=t_snd,scores={MC_SoundMusic=3,MC_SoundMusicNext=0,MC_SoundMusicStep=1}] run say FAIL:sound_queue_end
# A single music loops
execute as @e[tag=t_snd] run function mapcraft:sound/music/play {id:1}
execute as @e[tag=t_snd] run function mapcraft:built_in/sound/music/tick
execute as @e[tag=t_snd] run function mapcraft:built_in/sound/music/tick
execute if entity @e[tag=t_snd,scores={MC_SoundMusic=1,MC_SoundMusicTime=0,MC_SoundMusicStep=1}] run say PASS:sound_music_loop
execute unless entity @e[tag=t_snd,scores={MC_SoundMusic=1,MC_SoundMusicTime=0,MC_SoundMusicStep=1}] run say FAIL:sound_music_loop
# Push, then pop back
execute as @e[tag=t_snd] run function mapcraft:sound/music/push {id:3}
execute if entity @e[tag=t_snd,scores={MC_SoundMusic=3,MC_SoundMusicSaved=1}] as @e[tag=t_snd] run function mapcraft:sound/music/pop
execute if entity @e[tag=t_snd,scores={MC_SoundMusic=1,MC_SoundMusicSaved=0}] run say PASS:sound_push_pop
execute unless entity @e[tag=t_snd,scores={MC_SoundMusic=1,MC_SoundMusicSaved=0}] run say FAIL:sound_push_pop
# Ambience loops on its own channel
execute as @e[tag=t_snd] run function mapcraft:sound/ambience/play {id:4}
execute as @e[tag=t_snd] run function mapcraft:built_in/sound/ambience/tick
execute as @e[tag=t_snd] run function mapcraft:built_in/sound/ambience/tick
execute if entity @e[tag=t_snd,scores={MC_SoundAmb=4,MC_SoundAmbTime=0,MC_SoundAmbEnd=2,MC_SoundMusic=1}] run say PASS:sound_ambience_loop
execute unless entity @e[tag=t_snd,scores={MC_SoundAmb=4,MC_SoundAmbTime=0,MC_SoundAmbEnd=2,MC_SoundMusic=1}] run say FAIL:sound_ambience_loop
# Areas follow the zone tag (zone 1, set by the zone runtime): entering area 1 switches music and ambience now; leaving queues the spawn list and stops the ambience
execute as @e[tag=t_snd] run function mapcraft:sound/music/stop
execute as @e[tag=t_snd] run function mapcraft:sound/ambience/stop
tag @e[tag=t_snd] add mc.z.1
execute as @e[tag=t_snd] at @s run function mapcraft:built_in/sound/call {fn:"areas"}
execute if entity @e[tag=t_snd,scores={MC_SoundArea=1,MC_SoundMusic=1,MC_SoundAmb=4}] run say PASS:sound_area_enter
execute unless entity @e[tag=t_snd,scores={MC_SoundArea=1,MC_SoundMusic=1,MC_SoundAmb=4}] run say FAIL:sound_area_enter
tag @e[tag=t_snd] remove mc.z.1
execute as @e[tag=t_snd] at @s run function mapcraft:built_in/sound/call {fn:"areas"}
execute if entity @e[tag=t_snd,scores={MC_SoundArea=0,MC_SoundMusic=1,MC_SoundMusicNext=3,MC_SoundAmb=0}] run say PASS:sound_area_leave
execute unless entity @e[tag=t_snd,scores={MC_SoundArea=0,MC_SoundMusic=1,MC_SoundMusicNext=3,MC_SoundAmb=0}] run say FAIL:sound_area_leave
# A sound the map does not have fails alone
execute store success score #t_c MC_Calc as @e[tag=t_snd] run function mapcraft:sound/play {sound:"nothing/here"}
say PASS:sound_missing_survives
kill @e[tag=t_snd]
