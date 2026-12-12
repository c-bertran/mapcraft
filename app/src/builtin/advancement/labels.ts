import { useI18n } from 'vue-i18n';
import { humanize } from './ops';

export function useTriggerLabel() {
	const { t, te } = useI18n();
	const key = (trigger: string) => `builtin.advancement.main.trigger.${trigger}`;
	const label = (trigger: string): string => (te(key(trigger)) ? t(key(trigger)) : humanize(trigger).toLowerCase());
	const capLabel = (trigger: string): string => {
		const s = label(trigger);
		return s.charAt(0).toUpperCase() + s.slice(1);
	};
	return { label, capLabel };
}
