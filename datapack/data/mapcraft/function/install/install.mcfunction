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
# Sound
	scoreboard objectives add MC_Sound dummy
	scoreboard objectives add MC_SoundMusic dummy
	scoreboard objectives add MC_SoundMusicTime dummy
	scoreboard objectives add MC_SoundMusicEnd dummy
	scoreboard objectives add MC_SoundMusicStep dummy
	scoreboard objectives add MC_SoundMusicNext dummy
	scoreboard objectives add MC_SoundMusicSaved dummy
	scoreboard objectives add MC_SoundAmb dummy
	scoreboard objectives add MC_SoundAmbTime dummy
	scoreboard objectives add MC_SoundAmbEnd dummy
	scoreboard objectives add MC_SoundArea dummy
	scoreboard objectives add MC_SoundAreasOff dummy
# Cutscene
	scoreboard objectives add MC_CutsceneId dummy
	scoreboard objectives add MC_CutsceneNum dummy
	scoreboard objectives add MC_CutsceneTick dummy
	scoreboard objectives add MC_CutsceneLen dummy
	scoreboard objectives add MC_CutsceneActor dummy
