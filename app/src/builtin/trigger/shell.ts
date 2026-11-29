import { commandFormat, shellModel } from '@/types';

export default {
	name: 'trigger',
	builtin: true,
	fn: (args) => {
		if (args[2] === 'open') {
			if (!/^[0-9]+$/.test(args[3] ?? '')) throw new Error('Invalid trigger id');
			return commandFormat(args, { type: 'open', id: Number(args[3]) }, false);
		}
		if (args[2] === 'set-once') {
			if (!/^[0-9]+$/.test(args[3] ?? '') || !/^(true|false)$/.test(args[4] ?? '')) throw new Error('Invalid trigger set-once');
			return commandFormat(args, { type: 'set-once', id: Number(args[3]), onlyOnce: args[4] === 'true' }, false);
		}
		if (args[2] === 'delete') {
			if (!/^[0-9]+$/.test(args[3] ?? '')) throw new Error('Invalid trigger id');
			return commandFormat(args, { type: 'delete', id: Number(args[3]) }, false);
		}
		if (args[2] === 'set-zone') {
			const v = args.slice(3, 10);
			if (v.length !== 7 || v.some((e) => !/^-?[0-9]+$/.test(e))) throw new Error('Invalid trigger set-zone');
			const [id, ...p] = v.map(Number);
			return commandFormat(args, { type: 'set-zone', id, coordinates: { p1: p.slice(0, 3), p2: p.slice(3) } }, false);
		}
  const points = args.slice(2, 8).map(Number);
  if (points.length !== 6 || points.some((value) => !Number.isFinite(value)))
   throw new Error('Invalid trigger coordinates');
		return commandFormat(args, {
			coordinates: {
				p1: points.slice(0, 3),
				p2: points.slice(3),
			}
		});
	}
} as shellModel;
