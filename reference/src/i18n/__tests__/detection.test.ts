import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closestLanguage, languagesIn } from '../available';
import { systemLanguage } from '../i18n';

/** The language a browser asking for `languages` gets. */
function languageFor(...languages: string[]): string {
  vi.stubGlobal('navigator', { languages });
  return systemLanguage();
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('systemLanguage', () => {
  it.each([
    [['pt-BR', 'en'], 'pt-BR'],
    [['pt-PT', 'en'], 'pt-BR'],
    [['pt', 'en'], 'pt-BR'],
    [['de-AT', 'pt-PT', 'en'], 'pt-BR'],
    [['de-AT'], 'en'],
    [['en-AU', 'pt-BR'], 'en'],
    [['en-US', 'en'], 'en'],
    [[], 'en'],
  ])('gives a browser asking for %j %s', (languages, shown) => {
    expect(languageFor(...languages)).toBe(shown);
  });

  it('tells the scripts of a language apart', () => {
    const chinese = ['en', 'zh-Hans', 'zh-Hant'].map((code) => ({ code }));
    expect(closestLanguage('zh-TW', chinese)).toBe('zh-Hant');
    expect(closestLanguage('zh-CN', chinese)).toBe('zh-Hans');
    expect(closestLanguage('en-AU', chinese)).toBe('en');
    expect(closestLanguage('de', chinese)).toBe('de');
  });
});

describe('in production', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('DEV', false);
  });

  it('neither offers nor picks a draft', async () => {
    const { startI18n, systemLanguage: detected } = await import('../i18n');
    const { AVAILABLE_LANGUAGES, isLanguageChoice } = await import('../available');
    vi.stubGlobal('navigator', { languages: ['pt-BR', 'en'] });
    await startI18n('system');
    expect(AVAILABLE_LANGUAGES.every(({ status }) => status === 'ready')).toBe(true);
    expect(isLanguageChoice('pt-BR')).toBe(false);
    expect(detected()).toBe('en');
  });
});

describe('languagesIn', () => {
  const languages = [
    { code: 'en', status: 'ready' },
    { code: 'pt-BR', status: 'draft' },
  ] as const;
  const codes = (build: { dev: boolean; drafts: boolean }) =>
    languagesIn(languages, build).map(({ code }) => code);

  it('has the ready languages in a production build', () => {
    expect(codes({ dev: false, drafts: false })).toEqual(['en']);
  });

  it('has the drafts too in a dev build, or when the build asks for them', () => {
    expect(codes({ dev: true, drafts: false })).toEqual(['en', 'pt-BR']);
    expect(codes({ dev: false, drafts: true })).toEqual(['en', 'pt-BR']);
  });
});
