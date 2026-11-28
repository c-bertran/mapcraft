function mapcraft_editor_data:overlay/trigger/1
execute store result score #n ov if entity @e[tag=mapcraft.ov.trigger.1]
execute if score #n ov matches 14 run say PASS:overlay_trigger
execute unless score #n ov matches 14 run say FAIL:overlay_trigger
function mapcraft_editor_data:overlay/cutscene/1
execute store result score #n ov if entity @e[tag=mapcraft.ov.cutscene.1]
execute if score #n ov matches 11 run say PASS:overlay_cutscene
execute unless score #n ov matches 11 run say FAIL:overlay_cutscene
kill @e[tag=mapcraft.ov.trigger.1]
kill @e[tag=mapcraft.ov.cutscene.1]
forceload remove 96 96 143 127
say OVERLAY:DONE
