import { type Ctx, type With, num, str, ident, runAs, whoOf } from '../types.ts';

export const OPS = ['eq', 'ne', 'lt', 'le', 'gt', 'ge'];
const RANGE: Record<string, (v: number) => string> = { eq: (v) => `${v}`, ne: (v) => `${v}`, lt: (v) => `..${v - 1}`, le: (v) => `..${v}`, gt: (v) => `${v + 1}..`, ge: (v) => `${v}..` };

/** `if score <subject> matches <range>` for an operator of OPS (ne = unless). */
export const compare = (op: string, value: number, subject: string): string => `${op === 'ne' ? 'unless' : 'if'} score ${subject} matches ${(RANGE[op] ?? RANGE.eq)(value)}`;
/** A condition line: the result is 1 when the test (`if …` / `unless …`) holds. */
export const store = (ctx: Ctx, test: string): string => `execute store success score ${ctx.result} ${test}`;
/** The flow's `who` field applied to a command. */
export const asWho = (w: With, cmd: string): string => runAs(whoOf(w), cmd);
/** Lines of a free text: trimmed, no blank line, no leading slash. */
export const cmdLines = (text: string): string[] => text.split(/\r?\n/).map((l) => l.trim().replace(/^\//, '')).filter(Boolean);
export const flagHolder = (w: With, scope: string | undefined, k = 'flag'): string => scope === 'player' ? `@s mcf.${str(w, k)}` : `#${str(w, k)} MC_Flag`;
export { num, str, ident };
