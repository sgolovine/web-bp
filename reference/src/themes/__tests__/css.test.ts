import { describe, expect, it } from 'vitest';
import { TOKENS } from '../const/tokens';
import { neutral } from '../neutral';
import { ocean } from '../ocean';
import { DEFAULT_THEME_ID, THEMES } from '../registry';
import { lightThemeCss, themeCss, themesCss } from '../util/css';

describe('themeCss', () => {
  it('sets every token with light-dark()', () => {
    const css = themeCss(ocean, false);
    expect(css.startsWith('[data-theme="ocean"] {')).toBe(true);
    for (const token of TOKENS) {
      expect(css).toContain(
        `  --${token}: light-dark(${ocean.light[token]}, ${ocean.dark[token]});`,
      );
    }
  });

  it('also applies the default theme on :root', () => {
    expect(themeCss(neutral, true).startsWith(':root, [data-theme="neutral"] {')).toBe(true);
  });
});

describe('lightThemeCss', () => {
  it('sets every token to its light value', () => {
    const css = lightThemeCss(ocean, false);
    expect(css).not.toContain('light-dark(');
    for (const token of TOKENS) {
      expect(css).toContain(`  --${token}: ${ocean.light[token]};`);
    }
  });
});

describe('themesCss', () => {
  const all = themesCss(THEMES, DEFAULT_THEME_ID);
  const fallbackStart = all.indexOf('@supports not (color: light-dark(white, black)) {');
  const css = all.slice(0, fallbackStart);
  const fallback = all.slice(fallbackStart);

  it('has one block per theme, the default first and on :root', () => {
    expect(css.startsWith(`:root, [data-theme="${DEFAULT_THEME_ID}"] {`)).toBe(true);
    for (const theme of THEMES) {
      expect(css.split(`[data-theme="${theme.id}"] {`)).toHaveLength(2);
    }
    expect(css.match(/:root/g)).toHaveLength(1);
  });

  it("puts the default first even when the registry doesn't", () => {
    expect(themesCss([ocean, neutral], 'neutral').startsWith(':root, [data-theme="neutral"]')).toBe(
      true,
    );
  });

  it('uses light-dark() for every token and has no missing values', () => {
    expect(css.match(/light-dark\(/g)).toHaveLength(THEMES.length * TOKENS.length);
    expect(all).not.toContain('undefined');
  });

  it('ends with the light colors of every theme for a browser without light-dark()', () => {
    expect(fallbackStart).toBeGreaterThan(0);
    for (const theme of THEMES) {
      expect(fallback).toContain(lightThemeCss(theme, theme.id === DEFAULT_THEME_ID));
    }
    expect(fallback.trimEnd().endsWith('}')).toBe(true);
  });
});
