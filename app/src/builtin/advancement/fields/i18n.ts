import { useI18n } from 'vue-i18n';
import lang from './lang';

// Local messages until the manager merges lang.ts into the builtin's lang files: then this becomes a plain global `t`.
export const useFields = () => useI18n({ messages: lang, inheritLocale: true }).t;
