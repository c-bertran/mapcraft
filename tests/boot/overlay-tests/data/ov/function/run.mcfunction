function mapcraft_editor_data:overlay/trigger/1
execute store result score #n ov if entity @e[tag=mapcraft.ov.trigger.1]
execute if score #n ov matches 14 run say PASS:overlay_trigger
execute unless score #n ov matches 14 run say FAIL:overlay_trigger
function mapcraft_editor_data:overlay/cutscene/1
execute store result score #n ov if entity @e[tag=mapcraft.ov.cutscene.1]
execute if score #n ov matches 23 run say PASS:overlay_cutscene
execute unless score #n ov matches 23 run say FAIL:overlay_cutscene
# Point dialog: label ids are cutscene*1000 + key number; the dialog code 1000000000 + id*10 + 3 teleports to key 2 (eye height 75 - 1.62)
summon marker 100.5 70.0 100.5 {Tags:["ov_p"]}
execute as @e[tag=ov_p] run function mapcraft_editor_data:overlay/cutscene/k1002_dialog
scoreboard players set @e[tag=ov_p] MC_Gui 1000010023
execute as @e[tag=ov_p] run function mapcraft_editor:built_in/gui/ovdialog
execute if entity @e[tag=ov_p,x=120.5,y=73.38,z=110.5,distance=..0.01] run say PASS:overlay_cutscene_point_tp
execute unless entity @e[tag=ov_p,x=120.5,y=73.38,z=110.5,distance=..0.01] run say FAIL:overlay_cutscene_point_tp
execute if entity @e[tag=mapcraft.ov.cutscene.1,tag=mapcraft.ovk.cutscenekey,scores={mapcraft.ovid=1002}] run say PASS:overlay_cutscene_point_id
execute unless entity @e[tag=mapcraft.ov.cutscene.1,tag=mapcraft.ovk.cutscenekey,scores={mapcraft.ovid=1002}] run say FAIL:overlay_cutscene_point_id
kill @e[tag=ov_p]
kill @e[tag=mapcraft.ov.trigger.1]
kill @e[tag=mapcraft.ov.cutscene.1]
forceload remove 96 96 143 127
say OVERLAY:DONE
