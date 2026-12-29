import i18next, { t } from 'i18next';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { isShown, startI18n, switchLanguage } from '../i18n';

type Read = (
  language: string,
  namespace: string,
  done: (error: unknown, data: unknown) => void,
) => void;

const backend = () => i18next.services.backendConnector.backend as { read: Read };

/** Makes loading a language fail, as it does offline. */
const goOffline = () =>
  vi.spyOn(backend(), 'read').mockImplementation((_language, _namespace, done) => {
    done(new Error('offline'), null);
  });

// starting again forgets the languages loaded before
beforeEach(() => startI18n('en'));
afterEach(() => {
  vi.restoreAllMocks();
});

it('has English ready at once', () => {
  void startI18n('en');
  expect(i18next.isInitialized).toBe(true);
  expect(i18next.resolvedLanguage).toBe('en');
  expect(t('nav.items')).toBe('Items');
});

it('changes the language once it is loaded', async () => {
  expect(await switchLanguage('pt-BR')).toBe('changed');
  expect(i18next.resolvedLanguage).toBe('pt-BR');
  expect(t('nav.items')).toBe('Itens');
  expect(await switchLanguage('en')).toBe('changed');
  expect(t('nav.items')).toBe('Items');
});

it('stays as it was when the language fails to load, and tries again when asked', async () => {
  const offline = goOffline();
  expect(await switchLanguage('pt-BR')).toBe('failed');
  expect(i18next.resolvedLanguage).toBe('en');
  expect(isShown('pt-BR')).toBe(false);
  offline.mockRestore();
  expect(await switchLanguage('pt-BR')).toBe('changed');
  expect(isShown('pt-BR')).toBe(true);
});

it('goes back to the language on screen while another is loading', async () => {
  const slow = switchLanguage('pt-BR');
  expect(await switchLanguage('en')).toBe('changed');
  expect(await slow).toBe('replaced');
  expect(i18next.resolvedLanguage).toBe('en');
});

it('leaves it to the last of two switches to the same language', async () => {
  const results = await Promise.all([switchLanguage('pt-BR'), switchLanguage('pt-BR')]);
  expect(results).toEqual(['replaced', 'changed']);
});

it('counts the plural forms of each language', async () => {
  expect(t('items.count', { count: 1 })).toBe('1 item');
  expect(t('items.count', { count: 0 })).toBe('0 items');
  await switchLanguage('pt-BR');
  // Portuguese counts 0 as one, so a count that can show 0 has a `_zero` of its own
  expect(t('items.count', { count: 0 })).toBe('0 itens');
  expect(t('items.count', { count: 1 })).toBe('1 item');
  expect(t('items.count', { count: 2 })).toBe('2 itens');
});
