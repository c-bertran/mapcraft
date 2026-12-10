# Flow runtime without players: armor stands stand in for the activator. Generated stubs in mapcraft-data/function/flow (node app/src/core/flow/fixture.ts)
kill @e[tag=t_fl]
summon minecraft:armor_stand 215.5 70 215.5 {NoGravity:1b,Tags:["t_fl","t_fla"]}
summon minecraft:armor_stand 216.5 70 215.5 {NoGravity:1b,Tags:["t_fl","t_flb"]}
scoreboard players set #fl_yes MC_Calc 0
scoreboard players set #fl_no MC_Calc 0
scoreboard players set #fl_once MC_Calc 0
scoreboard players set #fl_changed MC_Calc 0
# Flow 1: the condition picks one branch
scoreboard players set #f_a MC_Flag 1
function mapcraft-data:flow/1/entry
execute if score #fl_yes MC_Calc matches 1 if score #fl_no MC_Calc matches 0 run say PASS:flow_branch_yes
execute unless score #fl_yes MC_Calc matches 1 run say FAIL:flow_branch_yes
execute unless score #fl_no MC_Calc matches 0 run say FAIL:flow_branch_yes
scoreboard players set #f_a MC_Flag 0
function mapcraft-data:flow/1/entry
execute if score #fl_yes MC_Calc matches 1 if score #fl_no MC_Calc matches 1 run say PASS:flow_branch_no
execute unless score #fl_yes MC_Calc matches 1 run say FAIL:flow_branch_no
execute unless score #fl_no MC_Calc matches 1 run say FAIL:flow_branch_no
# Flow 2: once per activator, so stand-in a twice and b once make two runs
execute as @e[tag=t_fla] run function mapcraft-data:flow/2/entry
execute as @e[tag=t_fla] run function mapcraft-data:flow/2/entry
execute as @e[tag=t_flb] run function mapcraft-data:flow/2/entry
execute if score #fl_once MC_Calc matches 2 if entity @e[tag=t_fla,tag=mc.f.2] run say PASS:flow_once_player
execute unless score #fl_once MC_Calc matches 2 run say FAIL:flow_once_player
# Flow 3: a map flag (+3), a player flag (7), and the flag.changed flow 5 that listens to the map flag
function mapcraft-data:flow/3/entry
execute as @e[tag=t_fla] run function mapcraft-data:flow/3/entry
execute if score #f_a MC_Flag matches 6 if score @e[tag=t_fla,limit=1] mcf.f_p matches 7 if score #fl_changed MC_Calc matches 2 run say PASS:flow_flag_set
execute unless score #f_a MC_Flag matches 6 run say FAIL:flow_flag_set
execute unless score @e[tag=t_fla,limit=1] mcf.f_p matches 7 run say FAIL:flow_flag_set
execute unless score #fl_changed MC_Calc matches 2 run say FAIL:flow_flag_set
# Flow 6: the map.load event ran with the install
execute if score #fl_loaded MC_Calc matches 1 run say PASS:flow_load_event
execute unless score #fl_loaded MC_Calc matches 1 run say FAIL:flow_load_event
