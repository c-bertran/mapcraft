# Args: x y z sx sy sz qx qy qz qw color tag (all numbers except tag). Generated overlays call this.
$summon minecraft:block_display $(x) $(y) $(z) {Tags:["mapcraft.editor","mapcraft.overlay","$(tag)","mapcraft.ovnew"],block_state:"minecraft:white_concrete",Glowing:1b,glow_color_override:$(color),transformation:{translation:[0f,0f,0f],left_rotation:[$(qx)f,$(qy)f,$(qz)f,$(qw)f],scale:[$(sx)f,$(sy)f,$(sz)f],right_rotation:[0f,0f,0f,1f]}}
function mapcraft-editor:overlay/spawn/done
