import type { App } from 'vue';

export const capitalize = (str: string): string => str.charAt(0).toUpperCase() + str.slice(1);
export const imgErr = (event: Event): void => {
 const target = event.target as HTMLImageElement;
 target.classList.add('img-error');
 target.src = toPublic('imgs/minecraft/no_data.png');
};
export const toPublic = (url: string): string => url;

declare module '@vue/runtime-core' {
 interface ComponentCustomProperties {
  $capitalize: typeof capitalize;
  $imgErr: typeof imgErr;
  $toPublic: typeof toPublic;
 }
}
export default {
 install(app: App): void {
  app.config.globalProperties.$capitalize = capitalize;
  app.config.globalProperties.$imgErr = imgErr;
  app.config.globalProperties.$toPublic = toPublic;
  app.provide('$capitalize', capitalize);
  app.provide('$imgErr', imgErr);
  app.provide('$toPublic', toPublic);
 }
};
