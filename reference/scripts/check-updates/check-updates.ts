/**
 * Checks in Chromium that users hear about every new version, and that the app opens without a
 * network:
 *
 *   pnpm build && pnpm check:updates [--shots <directory>]
 *
 * It serves the production build in dist/client, puts new versions live under an open app, and
 * looks for the update sheet. The unit tests of src/pwa.ts can't see how a real browser finds,
 * downloads and activates a worker. With `--shots` it also saves screenshots of the sheets, at
 * both widths, in light and in dark.
 */
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, type Locator, type Page } from 'playwright';
import { KEY_PREFIX, LAST_VERSION_KEY, STARTED_KEY } from '../../src/store/const/storage-keys.ts';
import { APP_NAME } from '../../src/ui/const/app-name.ts';
import type { Release } from '../../src/update/types.ts';
import { ABSENT_MS, CLOSED_MS, DESKTOP, PHONE, SETTLED_MS, SHOWN_MS } from './const.ts';
import { startSite } from './site.ts';
import type { Scenario, Stage } from './types.ts';

const { values } = parseArgs({ options: { shots: { type: 'string' } } });
const { version: BUILT } = JSON.parse(readFileSync('package.json', 'utf8'));

const release = (version: string, note?: string): Release => ({
  version,
  date: '2026-12-22',
  notes: { new: note ? [note] : [], improved: [], fixed: [] },
});
// far above any real version, so they are newer whatever the app's own version is
const FIRST = [release(BUILT)];
const SECOND = [release('90.0.0', 'The second version.'), ...FIRST];
const THIRD = [release('91.0.0', 'The third version.'), ...SECOND];
const FOURTH = [release('92.0.0', 'The fourth version.'), ...THIRD];
const INTERNAL = [release('90.0.0'), ...FIRST];

const offer = (page: Page, version: string) =>
  page.getByRole('dialog', { name: 'Update ready' }).filter({ hasText: version });
const updated = (page: Page) => page.getByRole('dialog', { name: `${APP_NAME} was updated` });
const seen = (locator: Locator) => locator.waitFor({ timeout: SHOWN_MS });

/** What the app does when the user comes back to it. */
const resume = (page: Page) =>
  page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

async function later(page: Page) {
  await page.getByRole('button', { name: 'Later' }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached' });
}

/** No sheet at all opens: for an app with nothing else open. */
async function absent(page: Page) {
  await page.waitForTimeout(ABSENT_MS);
  assert.equal(await page.getByRole('dialog').count(), 0, 'a sheet opened');
}

/** The update sheet doesn't open: for an app that has something else open. */
async function notOffered(page: Page) {
  await page.waitForTimeout(ABSENT_MS);
  const offers = page.getByRole('dialog', { name: 'Update ready' });
  assert.equal(await offers.count(), 0, 'the update sheet opened');
}

/** Saves the screen at both widths, in light and in dark, when asked to. */
async function shots(page: Page, name: string) {
  if (!values.shots) {
    return;
  }
  mkdirSync(values.shots, { recursive: true });
  for (const [width, viewport] of Object.entries({ phone: PHONE, desktop: DESKTOP })) {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ colorScheme });
      await page.waitForTimeout(SETTLED_MS);
      await page.screenshot({ path: join(values.shots, `${name}-${width}-${colorScheme}.png`) });
    }
  }
  await page.setViewportSize(PHONE);
  await page.emulateMedia({ colorScheme: null });
}

/** Waits until a downloaded version is waiting, so closing the app installs it. */
const downloaded = (page: Page) =>
  page.waitForFunction(async () =>
    Boolean((await navigator.serviceWorker.getRegistration())?.waiting),
  );

/** Closes the app, which lets a waiting version install itself, and opens it again. */
async function relaunch({ site, context, page }: Stage): Promise<Page> {
  await page.close();
  await new Promise((resolve) => setTimeout(resolve, CLOSED_MS));
  const next = await context.newPage();
  await next.goto(site.url);
  return next;
}

/** The app's own keys in this browser's storage. */
const savedKeys = (page: Page) =>
  page.evaluate(
    (prefix) => Object.keys(localStorage).filter((key) => key.startsWith(prefix)),
    KEY_PREFIX,
  );

const SCENARIOS: readonly Scenario[] = [
  {
    name: 'offers a deploy on resume, installs it, and does not tell it twice',
    run: async ({ site, page }) => {
      site.deploy(SECOND);
      await resume(page);
      await seen(offer(page, '90.0.0'));
      await shots(page, 'offer');
      const reloaded = page.waitForEvent('load');
      await page.getByRole('button', { name: 'Update now' }).click();
      await reloaded;
      await absent(page);
      assert.equal(
        await page.evaluate((key) => localStorage.getItem(key), LAST_VERSION_KEY),
        '90.0.0',
      );
    },
  },
  {
    name: 'offers a deploy at a cold launch',
    run: async (stage) => {
      await stage.page.close();
      stage.site.deploy(SECOND);
      const page = await stage.context.newPage();
      await page.goto(stage.site.url);
      await seen(offer(page, '90.0.0'));
    },
  },
  {
    name: 'offers every later deploy, also after Later',
    run: async ({ site, page }) => {
      for (const releases of [SECOND, THIRD, FOURTH]) {
        site.deploy(releases);
        await resume(page);
        await seen(offer(page, releases[0].version));
        await later(page);
      }
    },
  },
  {
    name: 'Later keeps the same version away',
    run: async ({ site, page }) => {
      site.deploy(SECOND);
      await resume(page);
      await seen(offer(page, '90.0.0'));
      await later(page);
      await resume(page);
      await absent(page);
    },
  },
  {
    name: 'offers a deploy at once when asked, also after Later',
    run: async ({ site, page }) => {
      await page.goto(new URL('/menu/info', site.url).href);
      const check = page.getByRole('button', { name: 'Check for updates' });
      await check.click();
      await page.getByText('You have the latest version').waitFor({ timeout: SHOWN_MS });
      await shots(page, 'info');
      site.deploy(SECOND);
      await check.click();
      await seen(offer(page, '90.0.0'));
      await later(page);
      await absent(page);
      await check.click();
      await seen(offer(page, '90.0.0'));
      const reloaded = page.waitForEvent('load');
      await page.getByRole('button', { name: 'Update now' }).click();
      await reloaded;
      await page.getByRole('button', { name: 'Version 90.0.0' }).click();
      await seen(
        page.getByRole('dialog', { name: 'What’s new' }).filter({ hasText: 'The second version.' }),
      );
      await shots(page, 'whats-new');
    },
  },
  {
    name: 'offers an update whose first download failed',
    run: async ({ site, page }) => {
      site.breakDownloads(true);
      site.deploy(SECOND);
      await resume(page);
      await absent(page);
      site.breakDownloads(false);
      await resume(page);
      await seen(offer(page, '90.0.0'));
    },
  },
  {
    name: 'tells what changed after an update installed itself, once',
    run: async (stage) => {
      stage.site.deploy(SECOND);
      await resume(stage.page);
      await downloaded(stage.page);
      const page = await relaunch(stage);
      await seen(updated(page).filter({ hasText: 'The second version.' }));
      await shots(page, 'updated');
      await page.getByRole('button', { name: 'Got it' }).click();
      await page.getByRole('dialog').waitFor({ state: 'detached' });
      await page.reload();
      await absent(page);
    },
  },
  {
    name: 'names the version in a toast when it has no notes',
    run: async (stage) => {
      stage.site.deploy(INTERNAL);
      await resume(stage.page);
      await downloaded(stage.page);
      const page = await relaunch(stage);
      const toast = page.locator('[data-slot="toast-title"]');
      await seen(toast.filter({ hasText: `${APP_NAME} was updated to 90.0.0` }));
      await shots(page, 'updated-toast');
    },
  },
  { name: 'says nothing at the first launch', run: ({ page }) => absent(page) },
  {
    // The first-visit page shows while the browser holds none of the app's keys, so a key saved
    // under it would end it without the user pressing Start.
    name: 'saves and opens nothing under the first-visit page, and offers once the app starts',
    firstVisit: true,
    run: async ({ site, page }) => {
      const start = page.getByRole('button', { name: 'Start', exact: true });
      await start.waitFor();
      site.deploy(SECOND);
      await resume(page);
      await downloaded(page);
      await absent(page);
      assert.deepEqual(await savedKeys(page), []);
      await start.click();
      await seen(offer(page, '90.0.0'));
    },
  },
  {
    name: 'waits for a full-screen task to end',
    run: async ({ site, page }) => {
      await page.goto(new URL('/items/new', site.url).href);
      site.deploy(SECOND);
      await resume(page);
      await downloaded(page);
      await notOffered(page);
      await page.getByRole('button', { name: 'Close new item' }).click();
      await seen(offer(page, '90.0.0'));
    },
  },
  {
    name: 'waits for an open sheet to close',
    run: async ({ site, page }) => {
      await page.goto(new URL('/menu/info', site.url).href);
      await page.getByRole('button', { name: 'How updates and dev tools work' }).click();
      const rules = page.getByRole('dialog', { name: 'How updates and dev tools work' });
      await rules.waitFor();
      site.deploy(SECOND);
      await resume(page);
      await downloaded(page);
      await notOffered(page);
      await page.keyboard.press('Escape');
      await rules.waitFor({ state: 'detached' });
      await seen(offer(page, '90.0.0'));
    },
  },
  {
    // What the precache is for. The server is stopped, not the browser set offline, so that a
    // file missing from the precache fails here whatever the browser does with its own flag.
    name: 'opens with the server gone, on every screen',
    run: async ({ site, page }) => {
      site.close();
      const failed: string[] = [];
      page.on('requestfailed', (request) => {
        const { pathname } = new URL(request.url());
        const reason = request.failure()?.errorText ?? 'failed';
        // Cut off by the next `goto`: a wait below that ended too early, not a missing file.
        // The screen it belongs to is still waited for by its text.
        if (reason === 'net::ERR_ABORTED') {
          return;
        }
        // the two the app asks the network for on purpose, and does without
        if (pathname !== '/sw.js' && pathname !== '/releases.json') {
          failed.push(`${pathname} (${reason})`);
        }
      });
      await page.reload();
      const open = (path: string) => page.goto(new URL(path, site.url).href);
      // a text of each screen: every route is a chunk of its own, and all must be precached
      for (const [path, text] of [
        ['/items', 'No items yet. Add your first one.'],
        ['/', 'Nothing to do yet. Add your first item.'],
        ['/items/new', 'Name it first'],
        ['/menu', 'Confirmations'],
        ['/menu/appearance', 'Theme'],
        ['/menu/confirmations', 'Ask before'],
        // this build offers one language, so the Language screen sends the user back to the Menu
        ['/menu/language', 'Confirmations'],
        ['/menu/info', 'Check for updates'],
      ]) {
        await open(path);
        await page.getByText(text).first().waitFor();
      }
      await page.getByRole('button', { name: `Version ${BUILT}` }).waitFor();
      // The two screens that need a save to open. The dev tools first, from Info, which is open:
      // their page is a chunk that loads only then.
      await page.getByRole('switch', { name: 'Dev tools' }).click();
      await page.getByRole('button', { name: 'Turn on' }).click();
      await open('/menu/dev');
      await page.getByRole('heading', { name: 'Layers' }).waitFor();
      // then an item of its own, made without a network
      await open('/items/new');
      await page.getByLabel('Name').fill('Made offline');
      await page.getByRole('button', { name: 'Save item' }).click();
      await page.getByRole('link', { name: 'Made offline' }).click();
      await page.getByRole('button', { name: 'Mark done' }).waitFor();
      assert.deepEqual(failed, [], 'not in the precache');
    },
  },
];

const browser = await chromium.launch();

/** Runs one scenario on a site and an app of its own; the app is installed and up to date. */
async function check({ name, firstVisit, run }: Scenario) {
  const site = await startSite(BUILT, FIRST);
  const context = await browser.newContext({ viewport: PHONE, locale: 'en-US' });
  try {
    if (!firstVisit) {
      // past the first-visit page, which stands in for the app and its sheets
      await context.addInitScript((key) => localStorage.setItem(key, 'yes'), STARTED_KEY);
    }
    const page = await context.newPage();
    await page.goto(site.url);
    // the worker has installed and taken the page: from here on a deploy is an update
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await run({ site, context, page });
    console.log(`ok    ${name}`);
    return true;
  } catch (error) {
    console.error(`FAIL  ${name}\n      ${error instanceof Error ? error.message : error}`);
    return false;
  } finally {
    await context.close();
    site.close();
  }
}

// side by side: they mostly wait
const results = await Promise.all(SCENARIOS.map(check));
await browser.close();
process.exit(results.every(Boolean) ? 0 : 1);
