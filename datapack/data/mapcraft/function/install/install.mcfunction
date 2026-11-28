## /!\ Do not made any change of this file /!\
##
##	Tags list
##		- Cursor:
##			[MC_Edit]
##			Type [Drawing, Selection]
##			Position [5blocks, 10blocks, 15blocks]
##			Raycast [In, On]
##	Team:
##		MC_[White,Green,Blue,Yellow,Purple,Red,NoClip]
##

# State (editor heartbeat, read by built_in/editor_guard)
	scoreboard objectives add mapcraft.state dummy
	schedule function mapcraft:built_in/editor_guard 40t
# Calc
	scoreboard objectives add MC_Calc dummy
	function mapcraft:built_in/math/reset
# Player
	scoreboard objectives add MC_PlayerID dummy
	scoreboard objectives add MC_PlayerX dummy
	scoreboard objectives add MC_PlayerY dummy
	scoreboard objectives add MC_PlayerZ dummy
	scoreboard objectives add MC_PlayerRx dummy
	scoreboard objectives add MC_PlayerRy dummy
# Trigger
	scoreboard objectives add MC_Trigger dummy
	scoreboard objectives add MC_LastTrigger dummy
	scoreboard objectives add MC_SaveTrigger dummy
# Music
	scoreboard objectives add MC_Music dummy
	scoreboard objectives add MC_MusicTime dummy
# Cutscene
	scoreboard objectives add MC_Cutscene dummy
	scoreboard objectives add MC_CutsceneSaveX dummy
	scoreboard objectives add MC_CutsceneSaveY dummy
	scoreboard objectives add MC_CutsceneSaveZ dummy
	scoreboard objectives add MC_CutsceneSaveRx dummy
	scoreboard objectives add MC_CutsceneSaveRy dummy
