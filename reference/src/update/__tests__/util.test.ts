import { describe, expect, it, vi } from 'vitest';
import { NO_NOTES } from '../const';
import { loadNews } from '../news';
import { offerFrom } from '../snooze';
import type { Release } from '../types';
import { compareVersions, isQuiet, newsOf, newsSince, nextDay } from '../util';

const release = (version: string, notes: Partial<Release['notes']> = {}): Release => ({
  version,
  date: '2026-12-22',
  notes: { ...NO_NOTES, ...notes },
});

describe('compareVersions', () => {
  it('compares by number, not by text', () => {
    expect(compareVersions('0.10.0', '0.9.5')).toBeGreaterThan(0);
    expect(compareVersions('0.9.5', '1.0.0')).toBeLessThan(0);
    expect(compareVersions('0.4.2', '0.4.2')).toBe(0);
  });
});

describe('newsOf', () => {
  it('gives one version with only its own notes', () => {
    const releases = [release('0.5.0', { new: ['Five.'] }), release('0.4.2', { new: ['Four.'] })];
    expect(newsOf(releases, '0.4.2')).toEqual({
      version: '0.4.2',
      notes: { new: ['Four.'], improved: [], fixed: [] },
    });
    expect(newsOf(releases, '0.4.1')).toBeNull();
    expect(newsOf('<html>', '0.4.2')).toBeNull();
  });
});

describe('newsSince', () => {
  it('gathers every release the user skipped, newest first', () => {
    const releases = [
      release('0.6.0', { new: ['Six.'] }),
      release('0.5.1'),
      release('0.5.0', { new: ['Five.'], fixed: ['A fix.'] }),
      release('0.4.2', { new: ['Already there.'] }),
    ];
    expect(newsSince(releases, '0.4.2')).toEqual({
      version: '0.6.0',
      notes: { new: ['Six.', 'Five.'], improved: [], fixed: ['A fix.'] },
    });
  });

  it('leaves out releases after the latest one asked for', () => {
    const releases = [
      release('0.6.0', { new: ['Six.'] }),
      release('0.5.0', { new: ['Five.'] }),
      release('0.4.2'),
    ];
    expect(newsSince(releases, '0.4.2', '0.5.0')).toEqual({
      version: '0.5.0',
      notes: { ...NO_NOTES, new: ['Five.'] },
    });
  });

  it('has a version but no notes for internal releases', () => {
    expect(newsSince([release('0.4.3')], '0.4.2')).toEqual({ version: '0.4.3', notes: NO_NOTES });
  });

  it.each([
    ['nothing newer', [release('0.4.2')]],
    ['no list', { version: '0.5.0' }],
    ['a release without notes', [{ version: '0.5.0' }]],
    ['a broken version', [release('next')]],
  ])('is null for %s', (_, releases) => {
    expect(newsSince(releases, '0.4.2')).toBeNull();
  });
});

describe('loadNews', () => {
  it('reads the releases past the HTTP cache', async () => {
    const request = vi.fn(async () => Response.json([release('0.5.0', { new: ['Five.'] })]));
    expect((await loadNews('0.4.2', request))?.version).toBe('0.5.0');
    expect(request).toHaveBeenCalledWith(
      '/releases.json',
      expect.objectContaining({ cache: 'no-store' }),
    );
  });

  it('is null offline, on an error and for a page in place of the file', async () => {
    const offline = async () => Promise.reject(new TypeError('Failed to fetch'));
    expect(await loadNews('0.4.2', offline)).toBeNull();
    expect(await loadNews('0.4.2', async () => new Response('', { status: 500 }))).toBeNull();
    expect(await loadNews('0.4.2', async () => new Response('<!doctype html>'))).toBeNull();
  });
});

describe('isQuiet', () => {
  const moment = { now: 10_000, lastInput: 8000, snoozedUntil: 0, visible: true, busy: false };

  it('waits for the user, for what they have open and for the snooze', () => {
    expect(isQuiet(moment)).toBe(true);
    expect(isQuiet({ ...moment, lastInput: 8001 })).toBe(false);
    expect(isQuiet({ ...moment, busy: true })).toBe(false);
    expect(isQuiet({ ...moment, visible: false })).toBe(false);
    expect(isQuiet({ ...moment, snoozedUntil: 10_001 })).toBe(false);
  });
});

describe('offerFrom', () => {
  const later = { version: '0.5.0', until: 5000 };

  it('puts off only the version "Later" was said to', () => {
    expect(offerFrom(null, { version: '0.5.0', notes: NO_NOTES })).toBe(0);
    expect(offerFrom(later, { version: '0.5.0', notes: NO_NOTES })).toBe(5000);
    expect(offerFrom(later, { version: '0.6.0', notes: NO_NOTES })).toBe(0);
  });

  it('keeps to the snooze when the version is not known', () => {
    expect(offerFrom(later, null)).toBe(5000);
  });
});

describe('nextDay', () => {
  it('is the coming midnight, over the end of a year too', () => {
    expect(nextDay(new Date(2026, 11, 31, 23, 59))).toBe(new Date(2027, 0, 1).getTime());
  });
});
