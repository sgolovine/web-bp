import { existsSync, readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME_ID, THEMES } from '../themes/registry';
import { themeColorHex } from '../themes/util/theme-color';
import { APP_NAME } from '../ui/const/app-name';

interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose?: string;
}

interface Manifest {
  name?: string;
  short_name?: string;
  theme_color?: string;
  background_color?: string;
  icons?: ManifestIcon[];
}

const publicFile = (name: string) => new URL(`../../public/${name}`, import.meta.url);

/** The web app manifest the site serves at /manifest.webmanifest. */
const manifest: Manifest = JSON.parse(readFileSync(publicFile('manifest.webmanifest'), 'utf8'));

/** The file in public/ that a root-relative URL such as `/pwa-192x192.png` serves. */
const publicPath = (url: string) => url.replace(/^\//, '');

interface Png {
  width: number;
  height: number;
  colorType: number;
  /** Unfiltered scanlines, without filter bytes. */
  pixels: Buffer;
}

interface Chunk {
  type: string;
  body: Buffer;
}

/** Every chunk of a PNG file from byte `at` on. */
function readChunks(file: Buffer, at: number): Chunk[] {
  if (at >= file.length) {
    return [];
  }
  const length = file.readUInt32BE(at);
  const chunk = {
    type: file.toString('ascii', at + 4, at + 8),
    body: file.subarray(at + 8, at + 8 + length),
  };
  return [chunk, ...readChunks(file, at + 12 + length)];
}

/** The PNG predictor for one byte, from the bytes to its left, above, and above-left. */
function predictor(filter: number, left: number, up: number, upLeft: number) {
  if (filter === 1) {
    return left;
  }
  if (filter === 2) {
    return up;
  }
  if (filter === 3) {
    return (left + up) >> 1;
  }
  if (filter !== 4) {
    return 0;
  }
  // Paeth: whichever neighbor is closest to left + up - upLeft
  const estimate = left + up - upLeft;
  const toLeft = Math.abs(estimate - left);
  const toUp = Math.abs(estimate - up);
  const toUpLeft = Math.abs(estimate - upLeft);
  if (toLeft <= toUp && toLeft <= toUpLeft) {
    return left;
  }
  return toUp <= toUpLeft ? up : upLeft;
}

/** Reads an 8-bit PNG and undoes the per-row filters. */
function readPng(file: URL): Png {
  const buf = readFileSync(file);
  expect(buf.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const chunks = readChunks(buf, 8);
  const header = chunks.find((chunk) => chunk.type === 'IHDR')?.body;
  if (header) {
    expect(header[8]).toBe(8); // bit depth
    expect(header[12]).toBe(0); // not interlaced
  }
  const width = header?.readUInt32BE(0) ?? 0;
  const height = header?.readUInt32BE(4) ?? 0;
  const colorType = header?.[9] ?? 0;
  const idat = chunks.filter((chunk) => chunk.type === 'IDAT').map((chunk) => chunk.body);
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[colorType];
  if (!channels) {
    throw new Error(`unsupported color type ${colorType}`);
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const pixels = Buffer.alloc(stride * height);
  // each byte is predicted from bytes already decoded, so this fills the buffer in place
  for (const row of Array(height).keys()) {
    const filter = raw[row * (stride + 1)];
    for (const column of Array(stride).keys()) {
      const value = raw[row * (stride + 1) + 1 + column];
      const left = column >= channels ? pixels[row * stride + column - channels] : 0;
      const up = row > 0 ? pixels[(row - 1) * stride + column] : 0;
      const upLeft =
        column >= channels && row > 0 ? pixels[(row - 1) * stride + column - channels] : 0;
      // biome-ignore lint/plugin/no-reassignment: PNG unfiltering writes each decoded byte into the pixel buffer it reads from
      pixels[row * stride + column] = (value + predictor(filter, left, up, upLeft)) & 0xff;
    }
  }
  return { width, height, colorType, pixels };
}

/** The first byte of a pixel that is not fully opaque, or -1. A PNG without alpha has none. */
function firstTransparentByte(png: Png): number {
  if (png.colorType !== 6) {
    expect(png.colorType).toBe(2); // RGB has no alpha
    return -1;
  }
  return png.pixels.findIndex((value, byte) => byte % 4 === 3 && value !== 255);
}

describe('the web app manifest', () => {
  const icons = manifest.icons ?? [];

  it('carries the name of the app', () => {
    expect(manifest.name).toBe(APP_NAME);
    expect(manifest.short_name).toBe(APP_NAME);
  });

  it('points every icon at a PNG in public/ of the stated size', () => {
    expect(icons.length).toBeGreaterThan(0);
    for (const icon of icons) {
      // root-relative, so the icons resolve the same from any page
      expect(icon.src, icon.src).toMatch(/^\/[^/]/);
      expect(existsSync(publicFile(publicPath(icon.src))), icon.src).toBe(true);
      const png = readPng(publicFile(publicPath(icon.src)));
      expect(`${png.width}x${png.height}`, icon.src).toBe(icon.sizes);
      expect(icon.type).toBe('image/png');
    }
  });

  it('has "any" icons at 192 and 512 and exactly one maskable icon', () => {
    const sizes = (purpose: string) =>
      icons.filter((icon) => (icon.purpose ?? 'any') === purpose).map((icon) => icon.sizes);
    expect(sizes('any')).toEqual(expect.arrayContaining(['192x192', '512x512']));
    expect(sizes('maskable')).toHaveLength(1);
  });

  it('has a maskable icon that is opaque to every edge', () => {
    // a launcher cuts its own shape out of it: a transparent corner would show as a hole
    const maskable = icons.find((icon) => icon.purpose === 'maskable');
    expect(firstTransparentByte(readPng(publicFile(publicPath(maskable?.src ?? ''))))).toBe(-1);
  });

  it("uses the default theme's light background for the splash screen and the window", () => {
    // a manifest holds one color, with no dark variant: the first paint after it is the page's own
    const theme = THEMES.find(({ id }) => id === DEFAULT_THEME_ID);
    const background = theme && themeColorHex(theme, 'light');
    expect(background).toBeDefined();
    expect(manifest.theme_color?.toLowerCase()).toBe(background);
    expect(manifest.background_color?.toLowerCase()).toBe(background);
  });

  it('ships a fully opaque 180×180 apple-touch-icon', () => {
    // iOS paints transparent pixels black
    const png = readPng(publicFile('apple-touch-icon.png'));
    expect([png.width, png.height]).toEqual([180, 180]);
    expect(firstTransparentByte(png)).toBe(-1);
  });
});
