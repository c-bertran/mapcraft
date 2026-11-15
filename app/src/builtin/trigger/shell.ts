import { commandFormat, shellModel } from '@/types';

export default {
	name: 'trigger',
	builtin: true,
	fn: (args) => {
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
