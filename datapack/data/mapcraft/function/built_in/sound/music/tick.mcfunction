scoreboard players add @s MC_SoundMusicTime 1
execute if score @s MC_SoundMusicTime >= @s MC_SoundMusicEnd run function mapcraft:built_in/sound/music/next
