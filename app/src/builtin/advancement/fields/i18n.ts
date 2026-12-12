import { useI18n } from 'vue-i18n';

export const useFields = () => {
	const { t } = useI18n();
	return (key: string) => t(`builtin.advancement.${key}`);
};
