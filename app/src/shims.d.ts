declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const c: DefineComponent<object, object, unknown>;
  export default c;
}
declare const ace: any; // vendored Ace global (not ported yet)
