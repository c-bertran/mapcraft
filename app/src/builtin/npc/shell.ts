import { commandFormat, shellModel } from '@/types';

// A log value is plain (`12.5`) or carries an NBT suffix (`12.5d`, `90.0f`).
const NUM = /^(-?[0-9]+(?:\.[0-9]+)?)[dDfF]?$/;

export default {
	name: 'npc',
	builtin: true,
	fn: (args) => {
		if (args[2] !== 'place' && args[2] !== 'add') return commandFormat(args, { error: 'command not exist' });
		const v = args.slice(3, 7).map((a) => NUM.exec(a ?? '')?.[1]);
		if (v.length !== 4 || v.some((e) => e === undefined)) throw new Error('Invalid npc position');
		const [x, y, z, rx] = v.map((e) => Math.round(Number(e) * 10) / 10);
		return commandFormat(args, { type: args[2], x, y, z, rx }, false);
	}
} as shellModel;
