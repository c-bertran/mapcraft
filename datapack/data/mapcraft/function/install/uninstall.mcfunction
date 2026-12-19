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
# Zones
	scoreboard objectives remove MC_Zone
# Flows
	scoreboard objectives remove MC_Flow
	scoreboard objectives remove MC_Flag
	scoreboard objectives remove MC_Leave
	scoreboard objectives remove MC_Death
# Debug
	scoreboard objectives remove MC_Trace
# Sound
	scoreboard objectives remove MC_Sound
	scoreboard objectives remove MC_SoundMusic
	scoreboard objectives remove MC_SoundMusicTime
	scoreboard objectives remove MC_SoundMusicEnd
	scoreboard objectives remove MC_SoundMusicStep
	scoreboard objectives remove MC_SoundMusicNext
	scoreboard objectives remove MC_SoundMusicSaved
	scoreboard objectives remove MC_SoundMusicTrack
	scoreboard objectives remove MC_SoundMusicTrackSaved
	scoreboard objectives remove MC_SoundSayId
	scoreboard objectives remove MC_SoundSayTime
	scoreboard objectives remove MC_SoundSayNext
	scoreboard objectives remove MC_SoundAmb
	scoreboard objectives remove MC_SoundAmbTime
	scoreboard objectives remove MC_SoundAmbEnd
	scoreboard objectives remove MC_SoundArea
	scoreboard objectives remove MC_SoundAreasOff
# NPC
	scoreboard objectives remove MC_Npc
	scoreboard objectives remove MC_NpcId
	scoreboard objectives remove MC_NpcTalk
	scoreboard objectives remove MC_NpcLine
	scoreboard objectives remove MC_NpcSel
	scoreboard objectives remove MC_NpcN
	scoreboard objectives remove MC_NpcSaid
	scoreboard objectives remove MC_NpcSlot
	scoreboard objectives remove MC_NpcIdle
	scoreboard objectives remove MC_NpcCam
	scoreboard objectives remove MC_NpcShot
	scoreboard objectives remove MC_NpcPend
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
