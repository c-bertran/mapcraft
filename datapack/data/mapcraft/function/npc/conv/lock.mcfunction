# Frozen view: half speed (a slight zoom, and less bounce before conv/hold snaps the player back)
attribute @s minecraft:movement_speed modifier add mapcraft:npc -0.5 add_multiplied_total
# F confirms only with a free offhand: the witness never takes the place of an item
execute unless items entity @s weapon.offhand * run function mapcraft:npc/conv/witness
execute if items entity @s weapon.offhand minecraft:paper[custom_data~{mapcraft_npc:1b}] run tag @s add mapcraft.npc.f
