import type { commandRet, shellModel } from '../types';

const COMMAND = '/mapcraft';

/** Read position in latest.log: bytes consumed so far + the trailing line still lacking its newline. */
export interface LogState { offset: number; rest: string }

/** A log that got smaller was rotated by the game: start over. */
export const rotate = (state: LogState, size: number): LogState =>
	size < state.offset ? { offset: 0, rest: '' } : state;

/** v1 line format: `... /mapcraft <name> <player> <args...>`; null when it is not a known command. */
export const parseLine = (line: string, commands: shellModel[]): { plugin: string; ret: commandRet } | null => {
	const at = line.indexOf(COMMAND);
	if (at === -1) return null;
	const args = line.substring(at + COMMAND.length).split(/\s/).filter((e) => e.length);
	const name = args[0]?.toLowerCase();
	const command = commands.find((c) => c.name.toLowerCase() === name);
	if (!command) return null;
	try {
		return { plugin: command.plugin, ret: command.fn(args) };
	} catch {
		return null; // untrusted line the command could not digest
	}
};

/** `text` = the `bytes` appended to the log since `state.offset`. Returns the new state and the commands of the complete lines. */
export const parseLog = (state: LogState, text: string, bytes: number, commands: shellModel[]) => {
	const lines = (state.rest + text).split(/\r?\n/);
	const rest = lines.pop() ?? '';
	return {
		state: { offset: state.offset + bytes, rest },
		commands: lines.flatMap((l) => parseLine(l, commands) ?? [])
	};
};
