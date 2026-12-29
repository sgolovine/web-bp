import { describe, expect, it } from 'vitest';
import { neutral } from '../neutral';
import { THEMES } from '../registry';
import { themeColorHex } from '../util/theme-color';

describe('themeColorHex', () => {
  it('gives the neutral background in each mode', () => {
    expect(themeColorHex(neutral, 'light')).toBe('#ffffff');
    expect(themeColorHex(neutral, 'dark')).toBe('#0a0a0a');
  });

  it('gives a 6-digit hex color for every theme and mode', () => {
    for (const theme of THEMES) {
      expect(themeColorHex(theme, 'light')).toMatch(/^#[0-9a-f]{6}$/);
      expect(themeColorHex(theme, 'dark')).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});
