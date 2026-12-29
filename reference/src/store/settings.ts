/**
 * The user's settings, persisted in localStorage. The pattern every store follows: a loader that
 * never throws, and changes that take the current value, save the next and return it.
 */
import { isLanguageChoice } from '../i18n/available';
import type { LanguageChoice } from '../i18n/languages';
import { CONFIRM_IDS, DEFAULT_SETTINGS } from './const/settings';
import { SETTINGS_KEY } from './const/storage-keys';
import type { ConfirmId, Settings } from './types/settings';
import { isRecord } from './util/guards';
import { readJson, writeJson } from './util/storage';

/**
 * Load the saved settings, repairing them field by field. A confirmation is off only when it
 * was saved as `false`: anything missing or malformed asks first. A language that is missing,
 * or that this build doesn't have, is `system`. The dev tools are on only when saved as `true`.
 */
export function loadSettings(): Settings {
  const raw = readJson(SETTINGS_KEY);
  const saved = isRecord(raw) && isRecord(raw.confirm) ? raw.confirm : {};
  const confirm = Object.fromEntries(
    CONFIRM_IDS.map((id) => [id, saved[id] !== false]),
  ) as Settings['confirm'];
  const language = isRecord(raw) ? raw.language : undefined;
  return {
    ...DEFAULT_SETTINGS,
    confirm,
    ...(isLanguageChoice(language) && { language }),
    devTools: isRecord(raw) && raw.devTools === true,
  };
}

function saveSettings(settings: Settings): Settings {
  writeJson(SETTINGS_KEY, settings);
  return settings;
}

/** Turn the confirmation of `id` on or off, and save. */
export function setConfirm(settings: Settings, id: ConfirmId, on: boolean): Settings {
  return saveSettings({ ...settings, confirm: { ...settings.confirm, [id]: on } });
}

/** Turn the dev tools on or off, and save. */
export function setDevTools(settings: Settings, on: boolean): Settings {
  return saveSettings({ ...settings, devTools: on });
}

/** Pick a language, or `system`, and save. */
export function setLanguage(settings: Settings, language: LanguageChoice): Settings {
  return saveSettings({ ...settings, language });
}
