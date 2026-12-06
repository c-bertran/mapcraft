# Public: plays a map sound to the executing player, at the player.
#	function mapcraft:sound/play {sound:"sfx/door/open"}
$function mapcraft:built_in/sound/call {fn:"event/$(sound)/play"}
