import { commandFormat, shellModel } from '@/types';

const INT = /^-?[0-9]+$/;
const ID = /^[0-9]+$/;

// `/mapcraft zone <player> <x1 y1 z1 x2 y2 z2>` creates; `open|set-enabled|delete|set-box|add-box <id> …` come from the in-game dialog.
export default {
	name: 'zone',
	builtin: true,
	fn: (args) => {
		const id = () => {
			if (!ID.test(args[3] ?? '')) throw new Error('Invalid zone id');
			return Number(args[3]);
		};
		const box = (from: number) => {
			const v = args.slice(from, from + 6);
			if (v.length !== 6 || v.some((e) => !INT.test(e))) throw new Error('Invalid zone box');
			const p = v.map(Number);
			return { p1: p.slice(0, 3), p2: p.slice(3) };
		};
		switch (args[2]) {
			case 'open': return commandFormat(args, { type: 'open', id: id() }, false);
			case 'delete': return commandFormat(args, { type: 'delete', id: id() }, false);
			case 'set-enabled':
				if (!/^(true|false)$/.test(args[4] ?? '')) throw new Error('Invalid zone set-enabled');
				return commandFormat(args, { type: 'set-enabled', id: id(), enabled: args[4] === 'true' }, false);
			case 'set-box':
				if (!/^[0-9]+$/.test(args[4] ?? '')) throw new Error('Invalid zone box index');
				return commandFormat(args, { type: 'set-box', id: id(), index: Number(args[4]), coordinates: box(5) }, false);
			case 'add-box': return commandFormat(args, { type: 'add-box', id: id(), coordinates: box(4) }, false);
			default: return commandFormat(args, { coordinates: box(2) });
		}
	}
} as shellModel;
