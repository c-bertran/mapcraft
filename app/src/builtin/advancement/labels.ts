import { useI18n } from 'vue-i18n';
import { humanize } from './ops';

/** Label of a trigger ("a player eats or drinks"): translated for the common ones, else the humanised id. */
export function useTriggerLabel() {
	const { t, te } = useI18n();
	const label = (trigger: string): string => (te(`builtin.advancement.main.trigger.${trigger}`) ? t(`builtin.advancement.main.trigger.${trigger}`) : humanize(trigger).toLowerCase());
	const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
	return { label, capLabel: (trigger: string) => cap(label(trigger)) };
}
