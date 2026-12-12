import type { commandRet, shellModel } from '../types';

const COMMAND = '/mapcraft';
const RELOAD = /\/mapcraft editor (\S+) reloaded (\d+)\s*$/i;

export interface LogState {
	offset: number;
	rest: string;
}

export const rotate = (state: LogState, size: number): LogState => (size < state.offset ? { offset: 0, rest: '' } : state);

const parseLine = (line: string, commands: shellModel[]): { plugin: string; ret: commandRet } | null => {
	const at = line.indexOf(COMMAND);
	if (at === -1) {
		return null;
	}
	const args = line.substring(at + COMMAND.length).split(/\s/).filter((e) => e.length);
	const name = args[0]?.toLowerCase();
	const command = commands.find((c) => c.name.toLowerCase() === name);
	if (!command) {
		return null;
	}
	try {
		return { plugin: command.plugin, ret: command.fn(args) };
	} catch {
		return null;
	}
};

export const parseReload = (line: string): { player: string; generation: number } | null => {
	const m = RELOAD.exec(line);
	return m ? { player: m[1], generation: Number(m[2]) } : null;
};

export const parseLog = (state: LogState, text: string, bytes: number, commands: shellModel[]) => {
	const lines = (state.rest + text).split(/\r?\n/);
	const rest = lines.pop() ?? '';
	return {
		state: { offset: state.offset + bytes, rest },
		commands: lines.flatMap((l) => parseLine(l, commands) ?? []),
		reloads: lines.flatMap((l) => parseReload(l) ?? []),
	};
};
