export default {
	seq: {
    relief: 'Relief',
    refresh: 'Refresh',
    reliefHint: 'The world on disk can lag behind the game. In single player, pause with Esc to save.',
    reliefCapped: 'Relief area limited to 512 × 512 blocks.',
    reliefError: 'Could not load relief',
    armed: "Waiting for in-game position (Esc to cancel)",
  "time": "Time",
  "camera": "Camera",
  "actors": "Actors",
  "actor": "Actor",
  "events": "Events",
  "event": "Event",
  "add": "Add",
  "once": "Once",
  "span": "Every tick",
  "key": "Key",
  "options": "Options",
  "fixed_start": "At the start",
  "fixed_during": "Every tick",
  "fixed_end_hook": "When the viewer leaves",
  "type": "Timing",
  "content": "Content",
  "command": "Command",
  "file": "mcfunction file",
  "openFile": "Open in editor",
  "delete": "Delete",
  "play": "Play",
  "pause": "Pause",
  "playGame": "Play in game",
  "copied": "Command copied",
  "topView": "Top view",
  "noKeys": "Add a camera key to begin",
  "transition": "Transition",
  "cut": "Cut",
  "takePosition": "Take my in-game position (Esc to cancel)",
  "entity": "Entity",
  "entityId": "Entity ID",
  "data": "SNBT data",
  "customPresence": "Custom presence",
  "from": "From (s)",
  "to": "To (s or end)",
  "ai": "AI",
  "silent": "Silent",
  "invulnerable": "Invulnerable",
  "gravity": "Gravity",
  "addKey": "Add key at playhead",
  "duration": "Duration",
  "origin": "Origin",
  "last": "Last camera position",
  "point": "Point",
  "copy": "Copy"
},
	notification: 'A cutscene has been modified',
	menu: {
		name: 'cutscene',
	},
	list: {
		title: 'cutscene list',
		add: 'add cutscene',
		addName: 'name of new cutscene'
	},
	option: {
		title: 'options',
		name: 'name',
		description: 'description',
		smooth: {
			label: 'smooth path',
			desc: 'the camera follows a curve through the points instead of straight lines'
		},
		end: {
			title: 'end of the cutscene',
			origin: {
				label: 'send the player back to where it started',
				desc: 'the exact position of the player is recorded at the start; at the end, it goes back there'
			},
			last: {
				label: 'leave the player at the last point',
				desc: 'at the end, the player stays where the camera stopped'
			},
			point: {
				label: 'teleport the player to a position',
				desc: 'at the end, the player is teleported to the position below (feet)'
			}
		}
	},
	content: {
		menu: {
			editStart: 'edit start mcfunction file',
			editDuring: 'edit the mcfunction that is executed during the cutscene',
			editEnd: 'edit end mcfunction file',
			option: 'edit options',
			save: {
				start: 'save cutscene',
				fail: 'save cutscene failed',
			},
			autosave: {
				fail: 'autosave cutscene failed',
			},
			generate: {
				start: 'generate cutscene',
				fail: 'generate cutscene failed'
			}
		},
		header: {
			time: 'time',
			x: 'x',
			y: 'y',
			z: 'z',
			rx: 'rx',
			ry: 'ry',
			duration: 'duration',
			transition: 'transition'
		},
		table: {
			s: 's',
			error: {
				noData: 'value is mandatory',
				noNeg: 'cannot be negative'
			}
		}
	}
};
