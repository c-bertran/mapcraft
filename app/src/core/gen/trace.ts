// Debug trace written by the generators: a chat line for every player while `#on MC_Trace` is 1 (datapack mapcraft:debug/on).
// Off, a traced line costs one score test.
type Part = { text: string; color?: string } | { selector: string };

export const txt = (text: string, color = 'gray'): Part => ({ text: text.replace(/[\r\n]+/g, ' '), color });
/** The entity running the function (the player, or the tracked entity). */
export const self: Part = { selector: '@s' };

/** One trace line; `when` adds execute conditions (`if score … matches 1`) before the line runs. */
export const trace = (parts: Part[], when = ''): string =>
	`execute if score #on MC_Trace matches 1 ${when ? `${when} ` : ''}run tellraw @a ${JSON.stringify([{ text: '[Mapcraft] ', color: 'gold' }, ...parts])}`;

/** The same line, always (the summaries of debug/check). */
export const say = (parts: Part[], when = ''): string =>
	`${when ? `execute ${when} run ` : ''}tellraw @a ${JSON.stringify([{ text: '[Mapcraft] ', color: 'gold' }, ...parts])}`;
