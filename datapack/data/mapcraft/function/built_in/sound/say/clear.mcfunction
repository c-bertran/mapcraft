# Ends the line of a voice: stops its timer and empties the action bar (a title shown by something else stays).
scoreboard players set @s MC_SoundSayTime 0
scoreboard players set @s MC_SoundSayId 0
title @s actionbar ""
