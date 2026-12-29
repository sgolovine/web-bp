import { type Color, contrastRatio, convertColor, parseColor, toGamut } from '@ui-sdk/core/color';
import { describe, expect, it } from 'vitest';
import { TOKENS } from '../const/tokens';
import { DEFAULT_THEME_ID, THEME_IDS, THEMES } from '../registry';
import type { Token } from '../types/theme';

const MODES = ['light', 'dark'] as const;

/** Text pairs that need 4.5:1: [text, background]. */
const TEXT_PAIRS: [Token, Token][] = [
  ['foreground', 'background'],
  ['card-foreground', 'card'],
  ['popover-foreground', 'popover'],
  ['primary-foreground', 'primary'],
  ['secondary-foreground', 'secondary'],
  ['accent-foreground', 'accent'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'card'],
  ['destructive-foreground', 'destructive'],
  ['success-foreground', 'success'],
  ['destructive', 'destructive-soft'],
  ['success', 'success-soft'],
  ['foreground', 'highlight'],
];

/** Fills on the background that need 3:1. */
const FILLS: Token[] = ['primary', 'destructive', 'success'];

/** The color as an sRGB screen shows it: browsers gamut-map an out-of-sRGB oklch color, like `destructive`. */
function color(text: string): Color {
  const parsed = parseColor(text);
  if (parsed === null) {
    throw new Error(`Not a color: ${text}`);
  }
  return toGamut(parsed, 'srgb');
}

/** `text` painted over the opaque `under`, as the browser composites it (in sRGB). */
function over(text: string, under: string): Color {
  const top = convertColor(color(text), 'srgb');
  const bottom = convertColor(color(under), 'srgb');
  const coords = top.coords.map(
    (coord, index) => top.alpha * (coord ?? 0) + (1 - top.alpha) * (bottom.coords[index] ?? 0),
  );
  return { space: 'srgb', coords: coords as Color['coords'], alpha: 1 };
}

describe('THEMES', () => {
  it('has unique kebab-case ids and includes the default', () => {
    expect(new Set(THEME_IDS).size).toBe(THEME_IDS.length);
    for (const id of THEME_IDS) {
      expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
    }
    expect(THEME_IDS).toContain(DEFAULT_THEME_ID);
  });

  it('has a label for every theme', () => {
    for (const theme of THEMES) {
      expect(theme.label.trim()).not.toBe('');
    }
  });

  describe.each(THEMES.map((theme) => [theme.id, theme] as const))('%s', (_id, theme) => {
    it.each(MODES)('defines exactly every token in %s as an oklch color', (mode) => {
      expect(Object.keys(theme[mode]).sort()).toEqual([...TOKENS].sort());
      for (const token of TOKENS) {
        expect(theme[mode][token], token).toMatch(/^oklch\(/);
        expect(parseColor(theme[mode][token])?.space, token).toBe('oklch');
      }
    });

    it.each(MODES)('has readable text pairs in %s (4.5:1)', (mode) => {
      const map = theme[mode];
      for (const [text, background] of TEXT_PAIRS) {
        const under = over(map[background], map.background);
        const ratio = contrastRatio(over(map[text], map.background), under);
        expect(ratio, `${text} on ${background}`).toBeGreaterThanOrEqual(4.5);
      }
    });

    it.each(MODES)('has visible fills on the background in %s (3:1)', (mode) => {
      const map = theme[mode];
      for (const fill of FILLS) {
        const ratio = contrastRatio(color(map[fill]), color(map.background));
        expect(ratio, fill).toBeGreaterThanOrEqual(3);
      }
    });
  });
});
