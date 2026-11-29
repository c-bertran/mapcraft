# A marker calls view like a viewer; the span must run at both inclusive bounds only.
summon marker 3.5 -59 3.5 {Tags:["t.cutscene.viewer"]}
data modify storage mapcraft:tmp cs.id set value 77
scoreboard players set #span MC_CutsceneTick 0
scoreboard players set #t MC_CutsceneTick 1
execute as @e[tag=t.cutscene.viewer,limit=1] at @s run function mapcraft:built_in/cutscene/view
scoreboard players set #t MC_CutsceneTick 2
execute as @e[tag=t.cutscene.viewer,limit=1] at @s run function mapcraft:built_in/cutscene/view
scoreboard players set #t MC_CutsceneTick 6
execute as @e[tag=t.cutscene.viewer,limit=1] at @s run function mapcraft:built_in/cutscene/view
scoreboard players set #t MC_CutsceneTick 7
execute as @e[tag=t.cutscene.viewer,limit=1] at @s run function mapcraft:built_in/cutscene/view
execute if score #span MC_CutsceneTick matches 2 run say PASS:cutscene_span
execute unless score #span MC_CutsceneTick matches 2 run say FAIL:cutscene_span
kill @e[tag=t.cutscene.viewer]
