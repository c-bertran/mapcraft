import { StreamLanguage, type StringStream } from '@codemirror/language';

// first: next word is a command name; key: next word is a key (selector argument or SNBT field);
// stack: 's' selector/block-state [], 'c' compound {}, 'l' list []
interface McState { first: boolean; key: boolean; stack: string[] }
const SUBCOMMANDS = new Set('as at positioned rotated facing align anchored in on summon if unless store run'.split(' '));
export const startState = (): McState => ({ first: true, key: false, stack: [] });

export function token(stream: StringStream, state: McState): string | null {
	if (stream.sol()) Object.assign(state, startState());
	if (stream.eatSpace()) return null;
	const key = state.key;
	state.key = false;
	const fresh = !stream.string.slice(0, stream.pos).trim(); // only spaces before on this line

	if (fresh && stream.peek() === '#') return stream.skipToEnd(), 'comment';
	if (fresh && stream.eat('$')) return 'meta';
	if (/^\s*\$/.test(stream.string) && stream.match(/^\$\(\w+\)/)) return 'variableName.special';
	if (stream.match(/^(?:"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)/)) return 'string';

	const ch = stream.peek() ?? '';
	if (ch && '{[]},'.includes(ch)) {
		stream.next();
		const { stack } = state;
		if (ch === '{' || ch === '[') stack.push(ch === '{' ? 'c' : 'cl'.includes(stack.at(-1) ?? '-') ? 'l' : 's');
		else if (ch !== ',') stack.pop();
		state.key = !'}]'.includes(ch) && 'cs'.includes(stack.at(-1) ?? '-');
		return ch === ',' ? 'punctuation' : 'bracket';
	}
	if (stream.match(/^(?:\.\.|[=:!<>])/)) return 'operator';
	if (stream.match(/^@[aeprsn]\b/)) return 'className';
	if (stream.match(/^[~^](?:-?\d*\.?\d+)?/)) return 'number.special';
	if (key && stream.match(/^[\w.+-]+(?=\s*[=:])/)) return 'propertyName';
	if (stream.match(/^(?:#?[\w.-]+:[\w./-]+|#[\w.-]+)/)) return 'typeName';
	if (stream.match(/^-?\d+(?:\.\d+)?[bBsSlLfFdD]?(?![\w:])/)) return 'number';
	if (!stream.match(/^[\w.+-]+/)) return stream.next(), null;

	const word = stream.current();
	if (state.first) return (state.first = false), 'keyword';
	if (SUBCOMMANDS.has(word) && !state.stack.length) return (state.first = word === 'run'), 'controlKeyword'; // run starts a new command
	if (word === 'true' || word === 'false') return 'atom';
	return state.stack.length ? 'string' : null;
}

export const mcfunction = StreamLanguage.define<McState>({ name: 'mcfunction', startState, token });
