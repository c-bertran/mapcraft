execute if score @s MC_SoundMusicStep matches 1.. run scoreboard players set @s MC_SoundMusicStep 0
execute if score @s MC_SoundMusicStep matches 0 run return run function mapcraft-data:sound/music/1/0
