/**
 * The i18next setup: English in the main bundle, every other language a chunk of its own.
 * `startI18n` runs once, before the routes render (`src/ui/translated.tsx`); `switchLanguage`
 * changes it. See README.md.
 */
import i18next, { type ResourceKey } from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import resourcesToBackend from 'i18next-resources-to-backend';
import { initReactI18next } from 'react-i18next';
import { AVAILABLE_LANGUAGES, closestLanguage } from './available';
import { ENGLISH, type LanguageChoice } from './languages';
import ui from './locales/en/ui.json';

/** The one file of a language: the words of the app. */
const NAMESPACE = 'ui';

/** The translation files, each loaded when it is asked for. Not the English one: it is in the bundle. */
const FILES = import.meta.glob<ResourceKey>(['./locales/*/*.json', '!./locales/en/*.json'], {
  import: 'default',
});

/** A language's file, as its own request. Rejects when the build has no such file. */
const readLanguage = (language: string, namespace: string): Promise<ResourceKey> =>
  FILES[`./locales/${language}/${namespace}.json`]();

/**
 * Starts i18next in the user's language, or in English if that one fails to load. English is
 * all in the bundle, so with it `i18next.isInitialized` is true as soon as this returns; the
 * promise is for a language with a file to load.
 */
export async function startI18n(choice: LanguageChoice): Promise<void> {
  await i18next
    .use(LanguageDetector)
    .use(resourcesToBackend(readLanguage))
    .use(initReactI18next)
    .init({
      // without one, the detector picks it
      lng: choice === 'system' ? undefined : choice,
      fallbackLng: ENGLISH,
      supportedLngs: AVAILABLE_LANGUAGES.map(({ code }) => code),
      // `pt-BR` only, without looking for a `pt`
      load: 'currentOnly',
      ns: [NAMESPACE],
      defaultNS: NAMESPACE,
      // complete, so that English has nothing to load
      resources: { [ENGLISH]: { [NAMESPACE]: ui } },
      initAsync: false,
      partialBundledLanguages: true,
      // an empty translation is one still to be written: it shows the English
      returnEmptyString: false,
      detection: {
        order: ['navigator'],
        // the settings save is the one place the choice is stored
        caches: [],
        convertDetectedLanguage: (code) => closestLanguage(code),
      },
      // `Translated` waits for the start, and `switchLanguage` for the file, so nothing suspends:
      // React holds back what suspended for 300 ms
      react: { useSuspense: false },
      // React escapes
      interpolation: { escapeValue: false },
    });
}

/** The language `system` comes to: the first the browser asks for that we have, else English. */
export function systemLanguage(): string {
  const { languageDetector, languageUtils } = i18next.services;
  return languageUtils.getBestMatchFromCodes(languageDetector?.detect());
}

/** The language a choice comes to, whether or not it is on screen. */
export const wantedLanguage = (choice: LanguageChoice): string =>
  choice === 'system' ? systemLanguage() : choice;

/** Whether the app is in the language of `choice`. It isn't after a start that couldn't load it. */
export const isShown = (choice: LanguageChoice): boolean =>
  wantedLanguage(choice) === i18next.resolvedLanguage;

/** The last switch asked for, so that a slower earlier one doesn't undo it. */
const latest: { id: symbol | null } = { id: null };

/**
 * Changes the language once its file is in. `failed` when it couldn't be loaded, and `replaced`
 * when another switch, even to the same language, was asked for meanwhile: then this one
 * changes nothing.
 */
export async function switchLanguage(
  choice: LanguageChoice,
): Promise<'changed' | 'failed' | 'replaced'> {
  const id = Symbol(choice);
  // biome-ignore lint/plugin/no-reassignment: this module's one piece of state, the last switch asked for
  latest.id = id;
  const code = wantedLanguage(choice);
  // `reloadResources` rather than `changeLanguage` alone: that one changes the language even when
  // loading fails, and never tries a failed file again
  if (!i18next.hasResourceBundle(code, NAMESPACE)) {
    await i18next.reloadResources([code]);
  }
  if (latest.id !== id) {
    return 'replaced';
  }
  if (!i18next.hasResourceBundle(code, NAMESPACE)) {
    return 'failed';
  }
  await i18next.changeLanguage(code);
  return 'changed';
}
