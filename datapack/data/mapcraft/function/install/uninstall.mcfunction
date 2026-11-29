## /!\ Do not made any change of this file /!\

# State
	scoreboard objectives remove mapcraft.state
	schedule clear mapcraft:built_in/editor_guard
# Calc
	scoreboard objectives remove MC_Calc
# Player
	scoreboard objectives remove MC_PlayerID
	scoreboard objectives remove MC_PlayerX
	scoreboard objectives remove MC_PlayerY
	scoreboard objectives remove MC_PlayerZ
	scoreboard objectives remove MC_PlayerRx
	scoreboard objectives remove MC_PlayerRy
# Trigger
	scoreboard objectives remove MC_Trigger
	scoreboard objectives remove MC_LastTrigger
	scoreboard objectives remove MC_SaveTrigger
# Music
	scoreboard objectives remove MC_Music
	scoreboard objectives remove MC_MusicTime
# Cutscene
	scoreboard objectives remove MC_CutsceneId
	scoreboard objectives remove MC_CutsceneNum
	scoreboard objectives remove MC_CutsceneTick
	scoreboard objectives remove MC_CutsceneLen
	scoreboard objectives remove MC_CutsceneActor
	data remove storage mapcraft:cutscene actors
	data remove storage mapcraft:cutscene frames
	data remove storage mapcraft:cutscene home
	# v1 objectives
	scoreboard objectives remove MC_Cutscene
	scoreboard objectives remove MC_CutsceneSaveX
	scoreboard objectives remove MC_CutsceneSaveY
	scoreboard objectives remove MC_CutsceneSaveZ
	scoreboard objectives remove MC_CutsceneSaveRx
	scoreboard objectives remove MC_CutsceneSaveRy
	datapack disable "file/mapcraft"
