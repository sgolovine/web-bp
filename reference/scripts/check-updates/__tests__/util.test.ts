import { expect, test } from 'vitest';
import { asVersion, builtPath } from '../util.ts';

test('a file served as another version names that version and its own assets', () => {
  const chunk = 'const version=`0.1.0`,other="0.1.0-beta.26";import("./items-CEuMVEWD.js")';
  expect(asVersion(chunk, '0.1.0', '90.0.0')).toBe(
    'const version=`90.0.0`,other="0.1.0-beta.26";import("./items-CEuMVEWD.v90.0.0.js")',
  );
});

test('the worker of another version differs, so the browser sees an update', () => {
  const worker =
    'precacheAndRoute([{url:"assets/landing-BQ-cHgxw.css",revision:null},{url:"index.html",revision:"0f3a"},{url:"pwa-192x192.png",revision:"77aa"}])';
  expect(asVersion(worker, '0.1.0', '90.0.0')).toBe(
    'precacheAndRoute([{url:"assets/landing-BQ-cHgxw.v90.0.0.css",revision:null},{url:"index.html",revision:"90.0.0"},{url:"pwa-192x192.png",revision:"77aa"}])',
  );
  expect(asVersion(worker, '0.1.0', '90.0.0')).not.toBe(asVersion(worker, '0.1.0', '91.0.0'));
});

test('a path of the live version leads back to the built file, and no other does', () => {
  expect(builtPath('/assets/items-CEuMVEWD.v90.0.0.js', '90.0.0')).toBe(
    '/assets/items-CEuMVEWD.js',
  );
  // an asset of the version before: that file is gone from the site
  expect(builtPath('/assets/items-CEuMVEWD.v0.1.0.js', '90.0.0')).toBe(
    '/assets/items-CEuMVEWD.v0.1.0.js',
  );
});
