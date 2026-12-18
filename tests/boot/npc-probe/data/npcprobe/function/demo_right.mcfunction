advancement revoke @s only npcprobe:click/right
tellraw @s {text:"right click"}
# Inline: a dialog file only loads with the world, never on /reload
dialog show @s {type:"minecraft:multi_action",title:{text:"NPC test"},body:{type:"minecraft:plain_message",contents:{text:"Choose a button."}},columns:1,actions:[{label:{text:"Button 1"},action:{type:"minecraft:run_command",command:"trigger npcprobe.choice set 1"}},{label:{text:"Button 2"},action:{type:"minecraft:run_command",command:"trigger npcprobe.choice set 2"}}],exit_action:{label:{text:"Close"}}}
