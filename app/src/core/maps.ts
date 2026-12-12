export interface SaveEntry {
	name: string;
	isDirectory: boolean;
	hasLevelDat: boolean;
	icon: string | false;
}

export interface MapItem {
	icon: string | false;
	name: string;
	path: string;
}

export const listMaps = (dir: string, entries: SaveEntry[]): MapItem[] =>
	entries
		.filter((e) => e.isDirectory && e.hasLevelDat)
		.map((e) => ({ icon: e.icon, name: e.name, path: `${dir}/${e.name}` }));
