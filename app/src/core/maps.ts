export interface SaveEntry {
	name: string;
	isDirectory: boolean;
	hasLevelDat: boolean;
	/** URL usable by an <img>, or false when the world has no icon.png */
	icon: string | false;
}

export interface MapItem {
	icon: string | false;
	name: string;
	path: string;
}

/** Minecraft worlds of a saves/ listing (a folder holding level.dat), in listing order like v1. */
export const listMaps = (dir: string, entries: SaveEntry[]): MapItem[] =>
	entries
		.filter((e) => e.isDirectory && e.hasLevelDat)
		.map((e) => ({ icon: e.icon, name: e.name, path: `${dir}/${e.name}` }));
