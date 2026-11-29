# The frames stay in the world save only while an instance of this cutscene plays
$execute unless entity @e[type=item_display,tag=mapcraft.cutscene.n$(id),tag=!mapcraft.cutscene.this] run data remove storage mapcraft:cutscene frames.c$(id)
$execute unless entity @e[type=item_display,tag=mapcraft.cutscene.n$(id),tag=!mapcraft.cutscene.this] run data remove storage mapcraft:cutscene actors.c$(id)
