# Block of the item in the player's inventory slot <slot>, placed at the current position. Run as the player.
# The block id is also kept in storage mapcraft_editor:brush s<slot> (bedrock if nothing was placed): the brushes `fill` with it.
$data modify storage mapcraft_editor:brush s$(slot) set value "minecraft:bedrock"
$data modify storage mapcraft_editor:tmp get_block.slot set value $(slot)
$execute unless data entity @s Inventory[{Slot:$(slot)b}] run setblock ~ ~ ~ minecraft:air
$execute unless data entity @s Inventory[{Slot:$(slot)b}] run data modify storage mapcraft_editor:brush s$(slot) set value "minecraft:air"
$execute if data entity @s Inventory[{Slot:$(slot)b}] run function mapcraft_editor:built_in/player/get_block/item with entity @s Inventory[{Slot:$(slot)b}]
