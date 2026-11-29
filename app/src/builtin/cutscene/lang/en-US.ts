export default {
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
