import type { Router } from 'vue-router';
import type { ComposerTranslation } from 'vue-i18n';

declare module 'vue' {
  interface ComponentCustomProperties {
    $router: Router;
    $t: ComposerTranslation;
  }
}
