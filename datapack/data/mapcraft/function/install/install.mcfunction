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
# Zones: #off<id> = 1 when the zone is disabled at runtime
	scoreboard objectives add MC_Zone dummy
# Flows: #off<id> = 1 when a flow is disabled, #once<id> and timers live in MC_Flow; MC_Flag holds the map flags; MC_Leave counts the times a player left
	scoreboard objectives add MC_Flow dummy
	scoreboard objectives add MC_Flag dummy
	scoreboard objectives add MC_Leave minecraft.custom:minecraft.leave_game
# MC_Death counts the deaths not seen yet: a living player with 1.. has just respawned (flow/respawn)
	scoreboard objectives add MC_Death deathCount
# Debug trace (debug/on, debug/off): #on = 1 while on, #beat counts the ticks of main meanwhile
	scoreboard objectives add MC_Trace dummy
# Sound
	scoreboard objectives add MC_Sound dummy
	scoreboard objectives add MC_SoundMusic dummy
	scoreboard objectives add MC_SoundMusicTime dummy
	scoreboard objectives add MC_SoundMusicEnd dummy
	scoreboard objectives add MC_SoundMusicStep dummy
	scoreboard objectives add MC_SoundMusicNext dummy
	scoreboard objectives add MC_SoundMusicSaved dummy
	scoreboard objectives add MC_SoundMusicTrack dummy
	scoreboard objectives add MC_SoundMusicTrackSaved dummy
	scoreboard objectives add MC_SoundSayId dummy
	scoreboard objectives add MC_SoundSayTime dummy
	scoreboard objectives add MC_SoundSayNext dummy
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
# NPCs: MC_Npc holds #t, #hide<id>, #busy<id> of the map NPCs and the conversation's work values, MC_NpcId the id of an NPC entity.
# A talking player: MC_NpcTalk (NPC id, 0 when not talking), MC_NpcLine, MC_NpcSel/MC_NpcN (selected/visible choices),
# MC_NpcSaid (its last choice), MC_NpcSlot (hotbar, for the wheel), MC_NpcIdle, MC_NpcCam (shot), MC_NpcShot (timer), MC_NpcPend (choice to run)
	scoreboard objectives add MC_Npc trigger
	scoreboard objectives add MC_NpcId dummy
	scoreboard objectives add MC_NpcTalk dummy
	scoreboard objectives add MC_NpcLine dummy
	scoreboard objectives add MC_NpcSel dummy
	scoreboard objectives add MC_NpcN dummy
	scoreboard objectives add MC_NpcSaid dummy
	scoreboard objectives add MC_NpcSlot dummy
	scoreboard objectives add MC_NpcIdle dummy
	scoreboard objectives add MC_NpcCam dummy
	scoreboard objectives add MC_NpcShot dummy
	scoreboard objectives add MC_NpcPend dummy
	scoreboard players set #m1 MC_Npc -1
	scoreboard players set #c15 MC_Npc 15
# Zones: apply the map's initial enabled state (only where not set yet)
	function mapcraft:built_in/zone/call {fn:"init"}
# Flows: objectives, initial values, then the map.load event
	function mapcraft:built_in/flow/call {fn:"load"}
# NPCs: kill the old entities, store the positions (presence respawns them)
	function mapcraft:built_in/npc/call {fn:"load"}
