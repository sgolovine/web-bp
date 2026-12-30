import { describe, expect, it } from 'vitest';
import { deviceOf, isInstalledApp, isIosSafari } from '../util/device';

const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
const IPHONE_CHROME =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0 Mobile/15E148 Safari/604.1';

describe('deviceOf', () => {
  it.each([
    [IPHONE, 5, 'ios'],
    ['Mozilla/5.0 (iPad; CPU OS 12_2 like Mac OS X) Safari/604.1', 5, 'ios'],
    // an iPad since iPadOS 13
    [MAC, 5, 'ios'],
    [MAC, 0, 'desktop'],
    ['Mozilla/5.0 (Linux; Android 16; Pixel 9) Chrome/143.0 Mobile Safari/537.36', 5, 'android'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0 Safari/537.36', 10, 'desktop'],
    ['Mozilla/5.0 (X11; Linux x86_64) Firefox/146.0', 0, 'desktop'],
  ])('%s with %i touch points is %s', (userAgent, maxTouchPoints, device) => {
    expect(deviceOf({ userAgent, maxTouchPoints })).toBe(device);
  });
});

describe('isIosSafari', () => {
  it('is true for Safari on an iPhone or iPad, the browser the install hint is written for', () => {
    expect(isIosSafari({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe(true);
    expect(isIosSafari({ userAgent: MAC, maxTouchPoints: 5 })).toBe(true);
  });

  it('is false for another browser on iOS, where the hint was never tried, and for Safari on a Mac', () => {
    expect(isIosSafari({ userAgent: IPHONE_CHROME, maxTouchPoints: 5 })).toBe(false);
    expect(isIosSafari({ userAgent: MAC, maxTouchPoints: 0 })).toBe(false);
  });
});

describe('isInstalledApp', () => {
  const view = (standalone: boolean | undefined, displayMode: string) => ({
    navigator: { standalone },
    matchMedia: (query: string) => ({ matches: query === `(display-mode: ${displayMode})` }),
  });

  it('is true in an installed app, by either way of telling', () => {
    expect(isInstalledApp(view(undefined, 'standalone'))).toBe(true);
    expect(isInstalledApp(view(true, 'browser'))).toBe(true);
  });

  it('is false in a browser', () => {
    expect(isInstalledApp(view(undefined, 'browser'))).toBe(false);
    expect(isInstalledApp(view(false, 'browser'))).toBe(false);
  });
});
