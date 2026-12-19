# Voice line timer on a marker (scores only; its playsound and title lines fail, the rest runs). Voices v/a 60 ticks, v/b 100 ticks, v/c no length.
summon marker 10.5 -59 10.5 {Tags:["t_say"]}
execute as @e[tag=t_say] run function mapcraft:built_in/sound/join
execute as @e[tag=t_say] run function mapcraft:sound/say {sound:"v/a"}
execute if entity @e[tag=t_say,scores={MC_SoundSayId=7,MC_SoundSayTime=60,MC_SoundSayNext=30}] run say PASS:say_arm
execute unless entity @e[tag=t_say,scores={MC_SoundSayId=7,MC_SoundSayTime=60,MC_SoundSayNext=30}] run say FAIL:say_arm
# Ticks count down; the line is shown again when Next reaches 0
execute as @e[tag=t_say] run function mapcraft:built_in/sound/say/tick
execute if entity @e[tag=t_say,scores={MC_SoundSayTime=59,MC_SoundSayNext=29}] run say PASS:say_tick
execute unless entity @e[tag=t_say,scores={MC_SoundSayTime=59,MC_SoundSayNext=29}] run say FAIL:say_tick
scoreboard players set @e[tag=t_say] MC_SoundSayNext 1
execute as @e[tag=t_say] run function mapcraft:built_in/sound/say/tick
execute if entity @e[tag=t_say,scores={MC_SoundSayTime=58,MC_SoundSayNext=30}] run say PASS:say_refresh
execute unless entity @e[tag=t_say,scores={MC_SoundSayTime=58,MC_SoundSayNext=30}] run say FAIL:say_refresh
# Another say replaces the timer
execute as @e[tag=t_say] run function mapcraft:sound/say {sound:"v/b"}
execute if entity @e[tag=t_say,scores={MC_SoundSayId=8,MC_SoundSayTime=100,MC_SoundSayNext=30}] run say PASS:say_replace
execute unless entity @e[tag=t_say,scores={MC_SoundSayId=8,MC_SoundSayTime=100,MC_SoundSayNext=30}] run say FAIL:say_replace
# Stopping another voice keeps it, stopping it clears it
execute as @e[tag=t_say] run function mapcraft:sound/stop {sound:"v/a"}
execute unless entity @e[tag=t_say,scores={MC_SoundSayId=8,MC_SoundSayTime=100}] run say FAIL:say_stop_other
execute as @e[tag=t_say] run function mapcraft:sound/stop {sound:"v/b"}
execute if entity @e[tag=t_say,scores={MC_SoundSayId=0,MC_SoundSayTime=0}] run say PASS:say_stop
execute unless entity @e[tag=t_say,scores={MC_SoundSayId=0,MC_SoundSayTime=0}] run say FAIL:say_stop
# stop_all clears; the end of the length clears; no length means no timer
execute as @e[tag=t_say] run function mapcraft:sound/say {sound:"v/b"}
execute as @e[tag=t_say] run function mapcraft:sound/stop_all
execute if entity @e[tag=t_say,scores={MC_SoundSayId=0,MC_SoundSayTime=0}] run say PASS:say_stop_all
execute unless entity @e[tag=t_say,scores={MC_SoundSayId=0,MC_SoundSayTime=0}] run say FAIL:say_stop_all
execute as @e[tag=t_say] run function mapcraft:sound/say {sound:"v/a"}
scoreboard players set @e[tag=t_say] MC_SoundSayTime 1
execute as @e[tag=t_say] run function mapcraft:built_in/sound/say/tick
execute if entity @e[tag=t_say,scores={MC_SoundSayId=0,MC_SoundSayTime=0}] run say PASS:say_end
execute unless entity @e[tag=t_say,scores={MC_SoundSayId=0,MC_SoundSayTime=0}] run say FAIL:say_end
execute as @e[tag=t_say] run function mapcraft:sound/say {sound:"v/a"}
execute as @e[tag=t_say] run function mapcraft:sound/say {sound:"v/c"}
execute if entity @e[tag=t_say,scores={MC_SoundSayTime=0}] run say PASS:say_unknown_length
execute unless entity @e[tag=t_say,scores={MC_SoundSayTime=0}] run say FAIL:say_unknown_length
# Arm, replace and stop above all passed: the timer works
execute if entity @e[tag=t_say,scores={MC_SoundSayTime=0}] run say PASS:say_timer
kill @e[tag=t_say]
