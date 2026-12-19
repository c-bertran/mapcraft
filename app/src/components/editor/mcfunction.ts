import { StreamLanguage, type StringStream } from '@codemirror/language';

export interface McState {
	first: boolean; // next word is a command name
	fresh: boolean; // nothing but spaces seen yet on this line
	macro: boolean;
	key: boolean; // next word is a key (selector argument or SNBT field)
	stack: string[]; // 's' selector/block-state [], 'c' compound {}, 'l' list []
}

const SUBCOMMANDS = new Set([
	'as', 'at', 'positioned', 'rotated', 'facing', 'align', 'anchored', 'in', 'on', 'summon',
	'if', 'unless', 'store', 'run',
]);

function top(state: McState): string | undefined {
	return state.stack[state.stack.length - 1];
}

export function token(stream: StringStream, state: McState): string | null {
	if (stream.sol()) {
		state.first = true;
		state.fresh = true;
		state.macro = false;
		state.key = false;
		state.stack = [];
	}
	if (stream.eatSpace()) return null;
	const fresh = state.fresh;
	const key = state.key;
	state.fresh = false;
	state.key = false;

	if (fresh && stream.peek() === '#') {
		stream.skipToEnd();
		return 'comment';
	}
	if (fresh && stream.eat('$')) {
		state.macro = true;
		return 'meta';
	}
	if (state.macro && stream.match(/^\$\(\w+\)/)) {
		// a macro variable may stand for a command: keep the command slot as is
		state.fresh = fresh;
		return 'variableName.special';
	}
	if (stream.match(/^"(?:[^"\\]|\\.)*"?/) || stream.match(/^'(?:[^'\\]|\\.)*'?/)) return 'string';

	const ch = stream.peek();
	if (ch === '{' || ch === '[') {
		stream.next();
		const t = top(state);
		state.stack.push(ch === '{' ? 'c' : t === 'c' || t === 'l' ? 'l' : 's');
		state.key = top(state) !== 'l';
		return 'bracket';
	}
	if (ch === '}' || ch === ']') {
		stream.next();
		state.stack.pop();
		return 'bracket';
	}
	if (ch === ',') {
		stream.next();
		const t = top(state);
		state.key = t === 'c' || t === 's';
		return 'punctuation';
	}
	if (stream.match(/^\.\./) || stream.match(/^[=:!<>]/)) return 'operator';

	if (stream.match(/^@[aeprsn]\b/)) return 'className';
	if (stream.match(/^[~^](?:-?\d*\.?\d+)?/)) return 'number.special';
	if (key && stream.match(/^[\w.+-]+(?=\s*[=:])/)) return 'propertyName';
	if (stream.match(/^#?[\w.-]+:[\w./-]+/) || stream.match(/^#[\w.-]+/)) return 'typeName';
	if (stream.match(/^-?\d+(?:\.\d+)?[bBsSlLfFdD]?(?![\w:])/)) return 'number';

	if (stream.match(/^[\w.+-]+/)) {
		const word = stream.current();
		if (state.first) {
			state.first = false;
			return 'keyword';
		}
		if (SUBCOMMANDS.has(word) && state.stack.length === 0) {
			if (word === 'run') state.first = true;
			return 'controlKeyword';
		}
		if (word === 'true' || word === 'false') return 'atom';
		return state.stack.length ? 'string' : null;
	}
	stream.next();
	return null;
}

export const startState = (): McState => ({ first: true, fresh: true, macro: false, key: false, stack: [] });

export const mcfunction = StreamLanguage.define<McState>({
	name: 'mcfunction',
	startState,
	copyState: (s) => ({ ...s, stack: [...s.stack] }),
	token,
});
