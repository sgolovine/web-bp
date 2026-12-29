import 'i18next';
import type ui from './locales/en/ui.json';

/** Types every key from the English file, so `t` rejects one that isn't there. */
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'ui';
    resources: { ui: typeof ui };
  }
}
