forceload add 0 0 15 15
summon minecraft:block_display 1 80 1 {block_state:"minecraft:white_concrete",Tags:["mapcraft.editor","rt.probe"]}
schedule function rt:check 60t
