type Part = { text: string; color?: string } | { selector: string };

export const txt = (text: string, color = 'gray'): Part => ({ text: text.replace(/[\r\n]+/g, ' '), color });
export const self: Part = { selector: '@s' };

const tag = { text: '[Mapcraft] ', color: 'gold' };
const tellraw = (parts: Part[]) => `tellraw @a ${JSON.stringify([tag, ...parts])}`;

export const trace = (parts: Part[], when = ''): string => `execute if score #on MC_Trace matches 1 ${when ? `${when} ` : ''}run ${tellraw(parts)}`;

export const say = (parts: Part[], when = ''): string => `${when ? `execute ${when} run ` : ''}${tellraw(parts)}`;
