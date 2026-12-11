import { useI18n } from 'vue-i18n';

// The fields strings live in the builtin's lang files, under `fields`.
export const useFields = () => {
	const { t } = useI18n();
	return (key: string, named?: Record<string, unknown>) => t(`builtin.advancement.${key}`, named ?? {});
};
