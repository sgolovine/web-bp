/**
 * Every localStorage key of the app, as `<app>:<thing>:v<N>`. Changing one loses every user's
 * save, so a new shape gets a new version number and a loader that reads the old one.
 */

/** What every key starts with: a browser with any such key has used the app before (`started.ts`). */
export const KEY_PREFIX = 'starter:';

/** When the user pressed Start on the first-visit page (`started.ts`). */
export const STARTED_KEY = 'starter:started:v1';
/** The settings: language, confirmations, dev tools (`settings.ts`). */
export const SETTINGS_KEY = 'starter:settings:v1';
/** The saved items (`items.ts`). */
export const ITEMS_KEY = 'starter:items:v1';
/** Light, dark or system (`appearance.ts`). */
export const COLOR_SCHEME_KEY = 'starter:color-scheme:v1';
/** The color theme's id (`appearance.ts`). */
export const THEME_KEY = 'starter:theme:v1';
/** Whether the install hint on Home was closed (`install-hint.ts`). */
export const INSTALL_HINT_KEY = 'starter:install-hint:v1';
