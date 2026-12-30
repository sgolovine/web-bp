import { describe, expect, it } from 'vitest';
import { NO_NOTES } from '../../../src/update/const.ts';
import {
  addSection,
  bumpFor,
  changelogSection,
  changesApp,
  isAppFile,
  nextVersion,
  parseCommits,
  parseNotes,
  setVersion,
  versionOf,
} from '../util.ts';

const PACKAGE = '{\n  "name": "starter",\n  "version": "0.4.2",\n  "dependencies": {}\n}\n';

describe('parseNotes', () => {
  it('reads the notes under each heading', () => {
    const text = '## New\n- Sort items.\n- Pick a theme.\n\n## Fixed\n- The list fits.\n';
    expect(parseNotes('a.md', text)).toEqual({
      new: ['Sort items.', 'Pick a theme.'],
      improved: [],
      fixed: ['The list fits.'],
    });
  });

  it('reads an internal change as no notes, with or without a reason', () => {
    expect(parseNotes('a.md', 'Internal\n')).toEqual(NO_NOTES);
    expect(parseNotes('a.md', 'Internal: a refactor.\n')).toEqual(NO_NOTES);
  });

  it.each([
    ['an empty file', ''],
    ['a heading without notes', '## New\n'],
    ['an unknown heading', '## Added\n- Items.\n'],
    ['a note above any heading', '- Items.\n'],
    ['a note that wraps', '## New\n- Items\n  and themes.\n'],
    ['internal along with notes', 'Internal\n## New\n- Items.\n'],
    ['a note that is too long', `## New\n- ${'a'.repeat(101)}\n`],
    ['too many notes', `## New\n${'- Items.\n'.repeat(6)}`],
  ])('refuses %s, naming the file', (_, text) => {
    expect(() => parseNotes('a.md', text)).toThrow(/^a\.md: /);
  });
});

describe('what counts as the app', () => {
  it.each([
    'src/ui/app.tsx',
    'src/i18n/locales/en/ui.json',
    'public/favicon.svg',
    'infra/pages/_headers',
    'scripts/build-sw/const.ts',
    'vite.config.ts',
    'tsconfig.json',
  ])('counts %s', (path) => {
    expect(isAppFile(path)).toBe(true);
  });

  it.each([
    'src/ui/__tests__/sections.test.ts',
    'scripts/build-sw/__tests__/locale-chunks.test.ts',
    'src/i18n/README.md',
    'AGENTS.md',
    '.github/workflows/ci.yml',
    'scripts/perf/perf.ts',
    'scripts/release/release.ts',
    'changelog/pending/sort.md',
    // the release's own output: counting it would make every release cause the next
    'public/releases.json',
  ])('leaves out %s', (path) => {
    expect(isAppFile(path)).toBe(false);
  });

  it('counts package.json only when its dependencies or its build script change', () => {
    const withScripts = (scripts: string) =>
      PACKAGE.replace('"dependencies"', `"scripts": ${scripts},\n  "dependencies"`);
    const built = withScripts('{ "build": "vite build" }');
    const dependency = PACKAGE.replace('{}', '{ "vaul": "1" }');
    expect(changesApp(['package.json'], PACKAGE, withScripts('{ "test": "vitest" }'))).toBe(false);
    expect(changesApp(['package.json'], PACKAGE, setVersion(PACKAGE, '0.5.0'))).toBe(false);
    expect(changesApp(['package.json'], PACKAGE, dependency)).toBe(true);
    // the build script decides what the site is made of
    expect(changesApp(['package.json'], PACKAGE, built)).toBe(true);
    expect(
      changesApp(['package.json'], built, withScripts('{ "build": "vite build && tsx sw.ts" }')),
    ).toBe(true);
    expect(
      changesApp(['package.json'], built, withScripts('{ "build": "vite build", "x": "y" }')),
    ).toBe(false);
  });

  it('counts the lockfile', () => {
    expect(changesApp(['pnpm-lock.yaml'], PACKAGE, PACKAGE)).toBe(true);
  });
});

describe('the version', () => {
  const change = { major: false, notes: NO_NOTES, appChanged: true };

  it('is a minor for something new, a patch for other changes and nothing without any', () => {
    expect(bumpFor({ ...change, notes: { ...NO_NOTES, new: ['Items.'], fixed: ['Lists.'] } })).toBe(
      'minor',
    );
    expect(bumpFor({ ...change, notes: { ...NO_NOTES, fixed: ['Lists.'] } })).toBe('patch');
    expect(bumpFor(change)).toBe('patch');
    expect(bumpFor({ ...change, appChanged: false })).toBeNull();
    expect(bumpFor({ ...change, major: true, appChanged: false })).toBe('major');
  });

  it('counts up and resets the smaller parts', () => {
    expect(nextVersion('0.4.9', 'patch')).toBe('0.4.10');
    expect(nextVersion('0.4.2', 'minor')).toBe('0.5.0');
    expect(nextVersion('0.4.2', 'major')).toBe('1.0.0');
    expect(() => nextVersion('0.4', 'patch')).toThrow();
  });

  it('is all that changes in package.json', () => {
    expect(versionOf(PACKAGE)).toBe('0.4.2');
    expect(setVersion(PACKAGE, '0.5.0')).toBe(PACKAGE.replace('0.4.2', '0.5.0'));
  });

  it('is not left as it was when the line is written another way', () => {
    // one line, or tabs: the release would be tagged with a version the app does not show
    expect(() => setVersion('{ "name": "starter", "version": "0.4.2" }', '0.5.0')).toThrow(
      /no line/,
    );
    expect(() => setVersion(PACKAGE.replaceAll('  "', '\t"'), '0.5.0')).toThrow(/no line/);
  });
});

describe('the technical changelog', () => {
  it('groups commits by type and leaves out release commits', () => {
    const commits = parseCommits(
      [
        'a1\tfix(ui): fit the list',
        'a2\tfeat!: themes',
        'a3\tchore(release): v0.4.2',
        'a4\tMinor tweaks',
      ].join('\n'),
    );
    expect(changelogSection('0.5.0', '2026-12-22', commits)).toBe(
      [
        '## 0.5.0 (2026-12-22)\n',
        '### Features\n\n- feat!: themes (a2)\n',
        '### Fixes\n\n- fix(ui): fit the list (a1)\n',
        '### Other\n\n- Minor tweaks (a4)\n',
      ].join('\n'),
    );
    expect(parseCommits('')).toEqual([]);
  });

  it('puts the newest release first, under the introduction', () => {
    expect(addSection('# Changelog\n\nIntro.\n\n## 0.1.0\n\nOld.\n', '## 0.2.0\n\n- New\n')).toBe(
      '# Changelog\n\nIntro.\n\n## 0.2.0\n\n- New\n\n## 0.1.0\n\nOld.\n',
    );
  });
});
