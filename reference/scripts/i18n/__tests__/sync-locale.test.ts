import { describe, expect, it } from 'vitest';
import { neededForms } from '../plural-forms.ts';
import { syncLocale } from '../sync-locale.ts';

describe('syncLocale', () => {
  it('follows the keys and order of English, and keeps the translations', () => {
    const english = { nav: { home: 'Home', items: 'Items' }, menu: { ask: 'Ask' } };
    const synced = syncLocale(english, { menu: { ask: 'Perguntar', gone: 'x' } }, 'pt-BR');
    expect(JSON.stringify(synced)).toBe(
      JSON.stringify({ nav: { home: '', items: '' }, menu: { ask: 'Perguntar' } }),
    );
  });

  it('gives a plural the forms the language needs', () => {
    const english = { open_one: '{{count}} open', open_other: '{{count}} open' };
    expect(Object.keys(syncLocale(english, {}, 'pt-BR'))).toEqual(['open_one', 'open_other']);
    expect(Object.keys(syncLocale(english, {}, 'ja'))).toEqual(['open_other']);
    expect(Object.keys(syncLocale(english, {}, 'pl'))).toEqual([
      'open_one',
      'open_few',
      'open_many',
      'open_other',
    ]);
  });

  it('keeps an optional form that is translated', () => {
    const english = { open_one: 'a', open_other: 'b' };
    expect(syncLocale(english, { open_many: 'de' }, 'pt-BR')).toEqual({
      open_one: '',
      open_many: 'de',
      open_other: '',
    });
  });

  it('keeps `_zero`, and a key that only looks like a plural', () => {
    const english = { items_zero: 'None', items_one: 'a', items_other: 'b', pick_one: 'Pick one' };
    expect(Object.keys(syncLocale(english, {}, 'ja'))).toEqual([
      'items_zero',
      'items_other',
      'pick_one',
    ]);
  });
});

describe('neededForms', () => {
  it('leaves out a form that only large numbers use', () => {
    expect(neededForms('pt-BR', false)).not.toContain('many');
    expect(neededForms('ru', false)).toContain('many');
  });
});
