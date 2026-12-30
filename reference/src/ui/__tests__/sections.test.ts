import { t } from 'i18next';
import { describe, expect, it } from 'vitest';
import { SECTIONS } from '../const/sections';
import type { Section } from '../types/sections';
import { isBelowSection, sectionOfPath, sectionTitle } from '../util/sections';

describe('the sections', () => {
  it('are five at most, so that each link in the bar is 64px wide at 320px', () => {
    expect(SECTIONS.length).toBeLessThanOrEqual(5);
  });

  it('end with the Menu, and each has one short word for a name', () => {
    expect(SECTIONS.at(-1)?.id).toBe('menu');
    for (const section of SECTIONS) {
      expect(t(section.title)).toMatch(/^\S{1,9}$/);
    }
  });

  it('put a count into words: each count label is a plural that says the number', () => {
    const labels = SECTIONS.flatMap((section) => section.countLabel ?? []);
    expect(labels).toContain('nav.itemsOpen');
    for (const label of labels) {
      expect(t(label, { count: 3 })).toContain('3');
    }
  });

  it('can have a count in any section: the label is any key, not the one of Items', () => {
    // `satisfies` is the test: `pnpm typecheck` fails here if the type narrows again
    const counted = { ...SECTIONS[0], countLabel: 'home.status' } satisfies Section;
    expect(t(counted.countLabel, { count: 2 })).toBe('2 items to do');
  });
});

describe('sectionOfPath', () => {
  it.each([
    ['/', 'home'],
    ['/items', 'items'],
    ['/items/', 'items'],
    ['/items/new', 'items'],
    ['/items/abc', 'items'],
    ['/menu/info', 'menu'],
    ['/itemsets', 'home'],
    ['/nowhere', 'home'],
  ])('%s belongs to %s', (path, id) => {
    expect(sectionOfPath(path).id).toBe(id);
  });
});

describe('isBelowSection', () => {
  it('is false on a hub, with or without a slash at the end', () => {
    for (const path of ['/', '/items', '/items/', '/menu']) {
      expect(isBelowSection(path)).toBe(false);
    }
  });

  it('is true on a screen below one', () => {
    for (const path of ['/items/new', '/items/abc', '/menu/info']) {
      expect(isBelowSection(path)).toBe(true);
    }
  });
});

describe('sectionTitle', () => {
  it('calls the Menu Settings from md up', () => {
    const menu = sectionOfPath('/menu');
    expect(sectionTitle(t, menu, false)).toBe('Menu');
    expect(sectionTitle(t, menu, true)).toBe('Settings');
    expect(sectionTitle(t, sectionOfPath('/items'), true)).toBe('Items');
  });
});
