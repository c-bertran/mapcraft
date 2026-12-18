
dialog clear @a
dialog show @a {type:"minecraft:notice",title:{text:"Inline"},body:{type:"minecraft:plain_message",contents:{text:"hi"}},action:{label:{text:"OK"},action:{type:"minecraft:run_command",command:"trigger npcprobe.choice set 1"}}}
say PASS:dialog_commands_parse
