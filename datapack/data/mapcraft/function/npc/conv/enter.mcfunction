# Called by a map line (mapcraft-data:npc/<id>/line/<l>) once it has set MC_NpcTalk, MC_NpcLine, MC_NpcSel, MC_NpcCam and #cine
function mapcraft:npc/conv/own
execute unless entity @s[tag=mapcraft.npc.talking] run function mapcraft:npc/conv/start
scoreboard players set @s MC_NpcIdle 0
execute if entity @s[tag=mapcraft.npc.cine] run function mapcraft:npc/cine/cut
function mapcraft:npc/conv/view
