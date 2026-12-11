import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { SUPPORTED_VERSIONS, registriesOf } from '../../../core/versions.ts';
import { entityKeys, triggersOf } from './triggers.ts';

const reportDir = (v: string) => fileURLToPath(new URL(`../../../../../.cache/reports/${v}/data/minecraft/advancement/`, import.meta.url));

function* jsonFiles(dir: string): Generator<string> {
	for (const f of readdirSync(dir)) {
		const p = dir + f;
		if (statSync(p).isDirectory()) yield* jsonFiles(p + '/');
		else if (f.endsWith('.json')) yield p;
	}
}

describe.each(SUPPORTED_VERSIONS)('advancement triggers %s', (v) => {
	it('has exactly the trigger_type registry', () => {
		const reg = registriesOf(v).trigger_type.map((id: string) => id.replace('minecraft:', '')).sort();
		expect(Object.keys(triggersOf(v)).sort()).toEqual(reg);
	});

	describe.skipIf(!existsSync(reportDir(v)))('covers vanilla advancements', () => {
		it('every criterion trigger and condition key is in the table', () => {
			const table = triggersOf(v);
			const missing: string[] = [];
			for (const file of jsonFiles(reportDir(v))) {
				const adv = JSON.parse(readFileSync(file, 'utf8'));
				for (const [name, c] of Object.entries<{ trigger: string; conditions?: Record<string, unknown> }>(adv.criteria ?? {})) {
					const trigger = c.trigger.replace('minecraft:', '');
					const fields = table[trigger];
					if (!fields) { missing.push(`${file} ${name}: trigger ${trigger}`); continue; }
					for (const key of Object.keys(c.conditions ?? {})) {
						if (!fields.some((f) => f.key === key)) missing.push(`${file} ${name}: ${trigger}.${key}`);
					}
				}
			}
			expect(missing).toEqual([]);
		}, 30000); // cold disk: walking the vanilla files can pass 5 s
	});
});

describe('entityKeys', () => {
	it('lists cause for fall_after_explosion', () => {
		expect(entityKeys('fall_after_explosion', '26.4')).toContain('cause');
	});
	it('includes list entity fields', () => {
		expect(entityKeys('channeled_lightning', '26.4')).toEqual(['player', 'victims']);
	});
});

describe('triggersOf', () => {
	it('falls back to the latest version', () => {
		expect(triggersOf('0.0')).toBe(triggersOf(SUPPORTED_VERSIONS[0]));
	});
});
