# Pop resumes the track that was playing: list 5 = three tracks, no loop. A marker carries the scores.
summon marker 10.5 -59 10.5 {Tags:["t_pop"]}
execute as @e[tag=t_pop] run function mapcraft:built_in/sound/join
execute as @e[tag=t_pop] run function mapcraft:sound/music/play {id:5}
execute as @e[tag=t_pop] run function mapcraft:sound/music/next
execute as @e[tag=t_pop] run function mapcraft:sound/music/next
execute unless entity @e[tag=t_pop,scores={MC_SoundMusic=5,MC_SoundMusicTrack=2,MC_SoundMusicStep=3}] run say FAIL:music_track_setup
execute as @e[tag=t_pop] run function mapcraft:sound/music/push {id:1}
execute if entity @e[tag=t_pop,scores={MC_SoundMusic=1,MC_SoundMusicSaved=5,MC_SoundMusicTrackSaved=2,MC_SoundMusicTrack=0}] run say PASS:music_push_track
execute unless entity @e[tag=t_pop,scores={MC_SoundMusic=1,MC_SoundMusicSaved=5,MC_SoundMusicTrackSaved=2,MC_SoundMusicTrack=0}] run say FAIL:music_push_track
execute as @e[tag=t_pop] run function mapcraft:sound/music/pop
execute if entity @e[tag=t_pop,scores={MC_SoundMusic=5,MC_SoundMusicTrack=2,MC_SoundMusicStep=3,MC_SoundMusicSaved=0,MC_SoundMusicTime=0,MC_SoundMusicEnd=2}] run say PASS:music_pop_track
execute unless entity @e[tag=t_pop,scores={MC_SoundMusic=5,MC_SoundMusicTrack=2,MC_SoundMusicStep=3,MC_SoundMusicSaved=0,MC_SoundMusicTime=0,MC_SoundMusicEnd=2}] run say FAIL:music_pop_track
# Nothing saved: pop stops
execute as @e[tag=t_pop] run function mapcraft:sound/music/pop
execute if entity @e[tag=t_pop,scores={MC_SoundMusic=0}] run say PASS:music_pop_none
execute unless entity @e[tag=t_pop,scores={MC_SoundMusic=0}] run say FAIL:music_pop_none
kill @e[tag=t_pop]
