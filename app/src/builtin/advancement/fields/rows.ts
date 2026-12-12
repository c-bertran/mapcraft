import { prune, type Obj } from './shape';

// Lists edited as rows: `to` builds the rows from the stored value, `from` stores them back (rows being typed are left out).
export interface RowConv {
	spec: string;
	blank: Obj;
	to: (v: any) => Obj[];
	from: (rows: Obj[]) => unknown;
}

export const CONV: Record<string, RowConv> = {
	effects: {
		spec: 'effect',
		blank: { id: '' },
		to: (e: Obj | undefined) => Object.entries(e ?? {}).map(([id, p]) => ({ ...(p as Obj), id })),
		from(rows) {
			const out: Obj = {};
			for (const { id, ...p } of rows) {
				const key = String(id ?? '').trim();
				if (key) out[key] = prune(p) ?? {};
			}
			return Object.keys(out).length ? out : undefined;
		}
	},
	tags: {
		spec: 'tag',
		blank: { expected: true },
		to: (tags: Obj[] | undefined) => (tags ?? []).map((t) => ({ ...t })),
		from(rows) {
			const out = rows.filter((r) => (r.id as string | undefined)?.length);
			return out.length ? out.map((r) => ({ id: r.id, expected: r.expected })) : undefined;
		}
	}
};
