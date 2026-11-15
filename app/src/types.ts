// Plain types (and one pure helper) the UI used to import from Electron / mapcraft-api.
/* eslint-disable @typescript-eslint/no-explicit-any */

export type minecraftVersion = string;

export interface commandRet {
	command: string;
	player: string;
	notification?: boolean;
	data: Record<string, any> | null
}

export interface ipcCommand {
	plugin: string;
	text: {
		title: string;
		description: string;
	};
	ret: commandRet
}

export interface shellModel {
	plugin: string;
	name: string;
	builtin?: boolean;
	fn: (args: string[]) => commandRet;
}

export function commandFormat(args: string[], data: Record<string, any> | null = null, notification = true): commandRet {
	return {
		command: args[0],
		player: args[1],
		notification,
		data
	};
}

export interface userStorage {
	username: string,
	minecraftUsername: string,
	offline: boolean,
	remember: boolean
}

export interface packInstall {
	description: string;
	url: string;
	version: string;
}

export interface softwareInstall {
	installer: {
		url: string;
		type: 'exe' | 'dmg' | 'appimage';
	};
	archive: {
		url: string;
		type: 'zip' | '7zip'
	}
}

interface updateInfo {
	version: string;
	description: string;
	unpackDir: string;
	release: softwareInstall | packInstall;
}

export interface update {
	software?: updateInfo;
	datapack?: updateInfo;
	resourcepack?: updateInfo;
}

export interface stat {
	datapack: number;
	resourcepack: number;
	software: number;
}
