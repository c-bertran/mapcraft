import type { QVueGlobals } from 'quasar';
import type { Router } from 'vue-router';
import type { ComposerTranslation } from 'vue-i18n';

declare module '@vue/runtime-core' {
  interface ComponentCustomProperties {
    $q: QVueGlobals;
    $router: Router;
    $t: ComposerTranslation;
  }
}
