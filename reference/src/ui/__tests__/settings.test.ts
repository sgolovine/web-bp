import { t } from 'i18next';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../store/const/settings';
import { confirmStatus, languageStatus } from '../util/settings';

describe('confirmStatus', () => {
  it('says whether every action asks first, none does, or how many do', () => {
    expect(confirmStatus(t, DEFAULT_SETTINGS)).toBe('All on');
    const one = {
      ...DEFAULT_SETTINGS,
      confirm: { ...DEFAULT_SETTINGS.confirm, deleteItem: false },
    };
    expect(confirmStatus(t, one)).toBe('3 of 4 on');
    const none = {
      ...DEFAULT_SETTINGS,
      confirm: { deleteItem: false, deleteDone: false, discardDraft: false, devTools: false },
    };
    expect(confirmStatus(t, none)).toBe('All off');
  });
});

describe('languageStatus', () => {
  it('names the language on screen, and says when it follows the system', () => {
    expect(languageStatus(t, DEFAULT_SETTINGS, 'en')).toBe('System · English');
    expect(languageStatus(t, { ...DEFAULT_SETTINGS, language: 'pt-BR' }, 'pt-BR')).toBe(
      'Português (Brasil)',
    );
  });
});
