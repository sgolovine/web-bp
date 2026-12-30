import type { Page } from 'playwright';
import { ITEMS_KEY } from '../../src/store/const/storage-keys.ts';
import type { Scenario } from './types.ts';

/** The first row of the Items list: the list has drawn. */
const firstRow = (page: Page) =>
  page.locator('ul[data-scroll-restoration-id="items"] li a').first().waitFor();

/** A section's link in the bottom bar. */
const section = (page: Page, path: string) => page.locator(`nav a[href="${path}"]`).first();

/**
 * The journeys: what a user does, on a save of a known size. Each step is timed from its action
 * to a check that would fail if the step stopped working. Setup stays outside `measure`.
 *
 * To add one, give it a stable id, a route and a save size. Use the controls a user uses (real
 * clicks and typing, found by role or by address) and end each step on what the user would see.
 * `smoke: true` only for common, fast paths. A journey for a screen the base doesn't have names
 * the screen's file in `featureFile`.
 *
 * A step that loads the page, the launch or a reload, passes `{ fromLoad: true }`, as both steps
 * of `items-start` do: it is timed from the start of that load. Without it the run stops and
 * says so, because the step's start was read from the clock of a page that is gone.
 */
export const scenarios: Readonly<Record<string, Scenario>> = {
  // launch: how long until the list is there, cold and with the files cached
  'items-start': {
    route: '/items',
    items: 100,
    smoke: true,
    async run(page, measure) {
      await measure('startup', () => firstRow(page), { fromLoad: true });
      await measure(
        'warm-reload',
        async () => {
          await page.reload({ waitUntil: 'commit' });
          await firstRow(page);
        },
        { fromLoad: true },
      );
    },
  },
  // moving between the sections, each a lazy chunk the first time
  'section-tour': {
    route: '/items',
    items: 100,
    smoke: true,
    async run(page, measure) {
      await firstRow(page);
      await measure('home', async () => {
        await section(page, '/').click();
        // a third of the sample items are done
        await page.getByText('67 items to do').waitFor();
      });
      await measure('menu', async () => {
        await section(page, '/menu').click();
        await page.locator('a[href="/menu/appearance"]').waitFor();
      });
      await measure('items', async () => {
        await section(page, '/items').click();
        await firstRow(page);
      });
    },
  },
  // a full-screen task and a save: the list must come back with the new item in it
  'new-item': {
    route: '/items',
    // a full list (`MAX_ITEMS`): the most a save and a redraw ever have to handle
    items: 500,
    async run(page, measure) {
      await firstRow(page);
      const name = page.getByLabel('Name', { exact: true });
      const save = page.getByRole('button', { name: 'Save item' });
      await measure('open', async () => {
        await page.locator('a[href="/items/new"]').click();
        await name.waitFor();
      });
      // Not measured: typing is the script's own speed, a frame or two for each key, and it
      // came out at 130 ms or 260 ms on the same build.
      await name.pressSequentially('Measured item');
      await save.and(page.locator(':not([data-disabled])')).waitFor();
      await measure('save', async () => {
        await save.click();
        await page.getByRole('link', { name: /^Measured item/ }).waitFor();
      });
      // on screen is not yet saved: the journey is done when storage has it
      const saved = await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key) ?? '{}').items?.[0]?.name,
        ITEMS_KEY,
      );
      if (saved !== 'Measured item') {
        throw new Error(`The item was not saved: the newest in storage is ${saved}`);
      }
    },
  },
};
