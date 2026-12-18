# Shows a dialog line to @s. Call: function mapcraft:npc/dialog with storage mapcraft:npc d
# d = {title: <text component>, body: <text component>, actions: [<dialog button>, ...] (at least one)}
$dialog show @s {type:"minecraft:multi_action",title:$(title),body:{type:"minecraft:plain_message",contents:$(body)},actions:$(actions),columns:1,exit_action:{label:{translate:"MC.npc.close",fallback:"Close"}}}
