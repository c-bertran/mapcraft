# Public: plays a voice sound to the executing player and shows its line in the action bar for the voice length.
#	function mapcraft:sound/say {sound:"voice/guard/halt"}
$function mapcraft:built_in/sound/call {fn:"event/$(sound)/say"}
