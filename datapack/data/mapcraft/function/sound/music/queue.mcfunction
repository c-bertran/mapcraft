# Public: plays music or music list <id> when the current track ends (now if nothing plays).
$scoreboard players set @s MC_SoundMusicNext $(id)
execute unless score @s MC_SoundMusic matches 1.. run function mapcraft:built_in/sound/music/next
