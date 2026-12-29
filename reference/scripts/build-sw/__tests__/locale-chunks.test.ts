import { matchesGlob } from 'node:path';
import { expect, it } from 'vitest';
import { languagesIn } from '../../../src/i18n/available.ts';
import { localeChunkName, unusedLocaleGlobs } from '../locale-chunks.ts';

it('names a translation chunk after its language', () => {
  expect(localeChunkName({ facadeModuleId: '/repo/src/i18n/locales/pt-BR/ui.json' })).toBe(
    'assets/locale-pt-BR.ui-[hash].js',
  );
  expect(localeChunkName({ facadeModuleId: '/repo/src/ui/app.tsx' })).toBe(
    'assets/[name]-[hash].js',
  );
  expect(localeChunkName({ facadeModuleId: null })).toBe('assets/[name]-[hash].js');
});

it('keeps the languages a build does not offer out of the precache', () => {
  const languages = [
    { code: 'en', status: 'ready' },
    { code: 'pt-BR', status: 'draft' },
  ] as const;
  const globs = (drafts: boolean) =>
    unusedLocaleGlobs(languagesIn(languages, { dev: false, drafts }), languages);
  expect(globs(false)).toContain('assets/locale-pt-BR.*.js');
  expect(globs(true)).not.toContain('assets/locale-pt-BR.*.js');
  expect(globs(true)).toContain('assets/locale-en.*.js');
});

it('keeps a language when one whose code it starts with is left out', () => {
  const [english, portuguese] = unusedLocaleGlobs(
    [{ code: 'pt-BR' }, { code: 'en-GB' }],
    [{ code: 'en' }, { code: 'en-GB' }, { code: 'pt' }, { code: 'pt-BR' }],
  );
  const file = (code: string) =>
    localeChunkName({ facadeModuleId: `/repo/src/i18n/locales/${code}/ui.json` });
  expect(matchesGlob(file('pt'), portuguese)).toBe(true);
  expect(matchesGlob(file('pt-BR'), portuguese)).toBe(false);
  expect(matchesGlob(file('en'), english)).toBe(true);
  expect(matchesGlob(file('en-GB'), english)).toBe(false);
});
