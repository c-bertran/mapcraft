forceload add -16 -16 31 15
say PASS:trivial
function t:get_block
data merge storage mapcraft-editor:brush {s7:"minecraft:dirt",s8:"minecraft:stone"}
function t:case/brush_cube_3_all
function t:case/brush_cube_3_air
function t:case/brush_cube_3_block
function t:case/brush_cube_5_all
function t:case/brush_cube_5_air
function t:case/brush_cube_5_block
function t:case/brush_sphere_3_all
function t:case/brush_sphere_3_air
function t:case/brush_sphere_3_block
function t:case/brush_sphere_5_all
function t:case/brush_sphere_5_air
function t:case/brush_sphere_5_block
function t:case/brush_diamond_3_all
function t:case/brush_diamond_3_air
function t:case/brush_diamond_3_block
function t:case/brush_diamond_5_all
function t:case/brush_diamond_5_air
function t:case/brush_diamond_5_block
function t:case/cursor_id
function t:case/cursor_owner
function t:case/cursor_aim
function t:case/cursor_shape
function t:case/instant_tp
function t:case/sel_box
function t:case/shape_box
function t:case/zone_edit
function t:case/label_ray
function t:case/sync_request
function t:case/zone_delete
function t:case/npc_place
function t:case/zone_add_box
function t:case/sound
function t:case/sound_say
function t:case/sound_pop_track
function t:case/jukebox_song
summon minecraft:block_display 1 80 1 {block_state:"minecraft:white_concrete",Tags:["mapcraft.editor","t.probe"]}
schedule function t:case/editor_guard_keeps 60t
forceload add 0 20 140 220
forceload add 200 0 520 140
schedule function t:case/copy_start 40t
schedule function t:case/copy_check 150t
schedule function t:case/fill_start 40t
schedule function t:case/fill_check 120t
schedule function t:case/undo_start 40t
schedule function t:case/undo_do 70t
schedule function t:case/undo_check 100t
schedule function t:case/overlay_start 40t
schedule function t:case/overlay_check 80t
schedule function t:case/cutscene_start 40t
schedule function t:case/cutscene_mid 45t
schedule function t:case/cutscene_state 46t
schedule function t:case/cutscene_face 47t
schedule function t:case/cutscene_rig 49t
schedule function t:case/cutscene_sequencer_observe 41t
schedule function t:case/cutscene_sequencer_check 70t
schedule function t:case/cutscene_each 72t
schedule function t:case/cutscene_orphan_start 75t
schedule function t:case/cutscene_orphan_check 78t
schedule function t:case/cutscene_end 70t
forceload add 1000 1000
schedule function t:case/cutscene_far 90t
schedule function t:case/cutscene_unloaded 110t
schedule function t:case/cutscene_from 130t
forceload add 200 200 230 230
schedule function t:case/zone_events 60t
schedule function t:case/zone_occupancy 62t
schedule function t:case/flow_events 64t
schedule function t:case/adv_done 66t
schedule function t:case/flow_basic 70t
schedule function t:case/flow_wait_a 120t
schedule function t:case/flow_wait_b 123t
schedule function t:case/flow_wait_mid 131t
schedule function t:case/flow_wait_check 134t
schedule function t:done 200t
