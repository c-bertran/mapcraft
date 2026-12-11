# A marker calls view like a viewer; the span must run at both inclusive bounds only.
summon marker 3.5 -59 3.5 {Tags:["t.cutscene.viewer"]}
data modify storage mapcraft:tmp cs.id set value 77
scoreboard players set #span MC_CutsceneTick 0
scoreboard players set #fl_cut_event MC_Calc 0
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
# Event 1 starts at tick 2: the flows' cutscene.event fires once, as the viewer (flow 14 counts it)
execute if score #fl_cut_event MC_Calc matches 1 run say PASS:cutscene_flow_event
execute unless score #fl_cut_event MC_Calc matches 1 run say FAIL:cutscene_flow_event
kill @e[tag=t.cutscene.viewer]
