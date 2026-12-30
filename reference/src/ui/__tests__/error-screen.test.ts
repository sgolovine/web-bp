import i18next from 'i18next';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { switchLanguage } from '@/i18n/i18n';
import { getRouter } from '@/router';
import { ErrorScreen } from '../error-screen';
import { errorText } from '../util/error-text';

afterEach(async () => {
  vi.restoreAllMocks();
  await switchLanguage('en');
});

describe('the error screen', () => {
  it('is what the router shows for any route that throws', () => {
    expect(getRouter().options.defaultErrorComponent).toBe(ErrorScreen);
  });

  it('stands alone: no router, no app state and no language gate around it', () => {
    const html = renderToStaticMarkup(createElement(ErrorScreen));
    expect(html).toContain('role="alert"');
    expect(html).toContain('Something went wrong');
    expect(html).toContain('Reload the app to try again.');
    expect(html).toMatch(/<button[^>]*>Reload<\/button>/);
  });

  it('is in the language on screen', async () => {
    await switchLanguage('pt-BR');
    expect(errorText('reload')).toBe('Recarregar');
  });

  it('is in English, from the file, when i18next has not started', async () => {
    await switchLanguage('pt-BR');
    vi.spyOn(i18next, 'isInitialized', 'get').mockReturnValue(false);
    expect(errorText('title')).toBe('Something went wrong');
    expect(renderToStaticMarkup(createElement(ErrorScreen))).toContain('>Reload<');
  });
});
