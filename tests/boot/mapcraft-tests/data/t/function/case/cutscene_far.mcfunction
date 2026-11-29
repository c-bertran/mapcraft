# Camera summoned where nothing but the viewer keeps the chunk loaded, far from the first frame
# (the viewer is sent there): the test drops its own ticket in the same tick, as a leaving player would
forceload remove 1000 1000
execute positioned 1000.5 -59 1000.5 run function mapcraft:built_in/cutscene/new {id:77}
schedule function t:case/cutscene_far_check 5t
