export default {
	build: {
		article: {
			1: 'Finished with your map? It\'s time to start building it',
			2: 'Via this function, your entire map will be generated, optimized and archived in a single file',
			3: 'This step may take a few minutes and may cause the application window to freeze. However, don\'t worry and be patient',
		},
		1: 'Installing the packs',
		2: 'Archiving the resource pack',
		3: 'Archiving the world',
		4: 'Your map is ready!',
		download: 'download',
		reinstall: {
			text: 'Reinstalls the Mapcraft data pack of the open map and the Mapcraft_[version] resource pack from scratch. The map resource pack (Mapcraft_[map]) and mapcraft-data are kept.',
			button: 'reinstall Mapcraft packs',
			confirm: 'click again to confirm',
			done: 'Mapcraft packs reinstalled. In game: /reload for the data pack, F3+T for the resource pack.'
		}
	},
	directory: {
		title: 'Folder path',
		game: 'Game',
		resource: 'Resource',
		save: 'Save',
		temp: 'Tempory'
	},
	minecraftVersion: {
		title: 'Target Minecraft version',
		latest: 'latest',
		help: 'Mapcraft generates the map\'s packs for this version. Open the world with that same version: a world already opened in a newer version cannot go back to it.',
		noMap: 'Open a map to choose its version.',
		changed: 'The map now targets Minecraft {v}: open the world with that version.'
	},
	minecraftUser: {
		title: 'Minecraft username',
		tooltip: 'The username you use in the game: Mapcraft will only intercept your commands. Leave empty to detect every player\'s commands',
		askTitle: 'Filter commands by player?',
		ask: 'Enter your Minecraft username so Mapcraft only detects your /mapcraft commands. Without a username, every player\'s commands are detected. You can change it in Options.',
		filter: 'Filter',
		noFilter: 'Detect all'
	}
};
